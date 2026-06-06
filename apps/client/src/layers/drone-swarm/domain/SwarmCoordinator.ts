import {
  HEARTBEAT_TIMEOUT_MS,
  MQTT_TOPICS,
  createEvent,
  type ArchitectureEvent,
  type CoverageCell,
  type DroneState,
  type GridPoint,
  type MqttTopic
} from "@daas/shared";
import { tickDroneAgent } from "./DroneAgent";
import { detectTimedOutFailures } from "./FailureDetector";
import { electTemporaryLeader } from "./LeaderElection";
import { PathPlanner } from "./PathPlanner";
import { calculateProgress, isBaseFootprint, key, redistributeCells, summarizeCoverage } from "./simulation";

export type RoutedEvent = {
  event: ArchitectureEvent;
  topic?: MqttTopic;
  qos?: 0 | 1 | 2;
};

export type SwarmRuntimeState = {
  grid: CoverageCell[];
  drones: DroneState[];
  missionId?: string;
  missionRunning: boolean;
  pendingFailureIds: Set<string>;
};

export type SwarmTickResult = {
  grid: CoverageCell[];
  drones: DroneState[];
  missionRunning: boolean;
  missionProgress: number;
  score: number;
  routedEvents: RoutedEvent[];
};

export function tickSwarm(state: SwarmRuntimeState): SwarmTickResult {
  if (!state.missionRunning) {
    return baseResult(state.grid, state.drones, state.missionRunning, []);
  }

  let grid = state.grid;
  const routedEvents: RoutedEvent[] = [];
  const columns = Math.max(...grid.map((cell) => cell.x)) + 1;
  const rows = Math.max(...grid.map((cell) => cell.y)) + 1;

  const drones = state.drones.map((drone) => {
    const planner = new PathPlanner(grid, columns, rows);
    const result = tickDroneAgent(drone, grid, planner);
    grid = result.grid;
    result.events.forEach((event) =>
      routedEvents.push(
        event.type === "BATTERY_STATUS" && event.priority === "critical"
          ? { event, topic: MQTT_TOPICS.ALERTS_CRITICAL, qos: 2 }
          : { event }
      )
    );
    if (result.lowBatteryReturn) {
      const redistribution = redistributeDroneWork(drone.id, state.drones, grid, true);
      grid = redistribution.grid;
      routedEvents.push({ event: redistribution.event });
    }
    return result.drone;
  });

  const coverageChanged = grid.some((cell, index) => {
    const previous = state.grid[index];
    return (
      previous?.status !== cell.status ||
      previous?.assignedDroneId !== cell.assignedDroneId ||
      previous?.sectorId !== cell.sectorId
    );
  });

  if (coverageChanged) {
    routedEvents.push({
      event: createEvent(
        "COVERAGE_UPDATE",
        "DroneSwarm",
        {
          missionId: state.missionId,
          ...summarizeCoverage(grid, drones),
        },
        "normal",
        "Cloud"
      ),
    });
  }

  const progress = calculateProgress(grid);
  const failedCount = drones.filter((drone) => drone.status === "failed").length;
  const score = Math.max(0, Math.round(progress * 10 - failedCount * 120));
  const activeWorkRemaining = drones.some((drone) => drone.status !== "failed" && drone.status !== "complete");
  const missionComplete = progress >= 100 || (!activeWorkRemaining && progress > 0);

  if (missionComplete && state.missionRunning) {
    const event = createEvent(
      "MISSION_COMPLETED",
      "MobileBase",
      { missionId: state.missionId, progress },
      "normal",
      "Cloud"
    );
    routedEvents.push({ event });
  }

  return { grid, drones, missionRunning: !missionComplete, missionProgress: progress, score, routedEvents };
}

export function emitHeartbeatsAndDetectFailures(state: SwarmRuntimeState, now = Date.now()): {
  grid: CoverageCell[];
  drones: DroneState[];
  pendingFailureIds: Set<string>;
  routedEvents: RoutedEvent[];
} {
  const routedEvents: RoutedEvent[] = [];
  let grid = state.grid;
  let drones = state.drones.map((drone) => {
    if (drone.status === "failed") return drone;
    const heartbeat = createEvent(
      "HEARTBEAT_SIGNAL",
      "Drone",
      { droneId: drone.id, battery: drone.battery, position: { x: drone.x, y: drone.y } },
      "critical",
      "DroneSwarm"
    );
    routedEvents.push({ event: heartbeat });
    return { ...drone, lastHeartbeatAt: now };
  });

  const pendingFailureIds = new Set(state.pendingFailureIds);
  detectTimedOutFailures(drones, pendingFailureIds, now, HEARTBEAT_TIMEOUT_MS).forEach((droneId) => {
    pendingFailureIds.delete(droneId);
    const failure = handleDetectedFailure(droneId, drones, grid);
    drones = failure.drones;
    grid = failure.grid;
    routedEvents.push(...failure.routedEvents);
  });

  return { grid, drones, pendingFailureIds, routedEvents };
}

export function handleDetectedFailure(
  droneId: string,
  drones: DroneState[],
  grid: CoverageCell[]
): { drones: DroneState[]; grid: CoverageCell[]; routedEvents: RoutedEvent[] } {
  const startedAt = performance.now();
  const routedEvents: RoutedEvent[] = [
    {
      event: createEvent("DRONE_FAILURE", "DroneSwarm", { droneId }, "critical", "Cloud"),
      topic: MQTT_TOPICS.ALERTS_CRITICAL,
      qos: 2
    }
  ];

  const election = electTemporaryLeader(drones);
  if (election.event) routedEvents.push({ event: election.event });

  const redistribution = redistributeDroneWork(droneId, election.drones, grid, false);
  const reconfigurationMs = Math.round((performance.now() - startedAt) * 10) / 10;
  routedEvents.push({
    event: {
      ...redistribution.event,
      payload: {
        ...redistribution.event.payload,
        reconfigurationMs,
        responseBudgetMs: 60000,
        withinBudget: reconfigurationMs <= 60000
      }
    }
  });

  return { drones: election.drones, grid: redistribution.grid, routedEvents };
}

export function redistributeDroneWork(
  droneId: string,
  drones: DroneState[],
  grid: CoverageCell[],
  returning: boolean
): { grid: CoverageCell[]; event: ArchitectureEvent } {
  const assignments = redistributeCells(droneId, drones, grid);
  const byCell = new Map<string, string>();
  Object.entries(assignments).forEach(([assignedDroneId, cells]) => {
    cells.forEach((cell) => byCell.set(key(cell), assignedDroneId));
  });

  const updatedGrid = grid.map((cell) => {
    const assignedDroneId = byCell.get(key(cell));
    return assignedDroneId ? { ...cell, assignedDroneId, status: "assigned" as const } : cell;
  });

  return {
    grid: updatedGrid,
    event: createEvent(
      "SECTOR_REDISTRIBUTION",
      "DroneSwarm",
      {
        droneId,
        reason: returning ? "LOW_BATTERY_RTH" : "FAILURE",
        reassignedCells: Object.fromEntries(Object.entries(assignments).map(([id, cells]) => [id, cells.length]))
      },
      "critical",
      "Cloud"
    )
  };
}

export function placeObstacle(grid: CoverageCell[], point: GridPoint): CoverageCell[] {
  const targetKey = key(point);
  return grid.map((cell) => {
    if (key(cell) === targetKey && isBaseFootprint(cell)) return cell;
    if (key(cell) !== targetKey || cell.status === "covered") return cell;
    if (cell.status === "obstacle") {
      return { ...cell, status: cell.assignedDroneId ? "assigned" : "empty" };
    }
    return { ...cell, status: "obstacle" };
  });
}

function baseResult(
  grid: CoverageCell[],
  drones: DroneState[],
  missionRunning: boolean,
  routedEvents: RoutedEvent[]
): SwarmTickResult {
  const progress = calculateProgress(grid);
  const failedCount = drones.filter((drone) => drone.status === "failed").length;
  const score = Math.max(0, Math.round(progress * 10 - failedCount * 120));
  return { grid, drones, missionRunning, missionProgress: progress, score, routedEvents };
}
