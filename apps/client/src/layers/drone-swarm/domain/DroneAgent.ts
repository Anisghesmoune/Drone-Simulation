import { createEvent, type ArchitectureEvent, type CoverageCell, type DroneState, type GridPoint } from "@daas/shared";
import { BASE_RETURN_POINT, key } from "./simulation";
import { PathPlanner } from "./PathPlanner";

const BASE_POINT: GridPoint = BASE_RETURN_POINT;

export type DroneTickResult = {
  drone: DroneState;
  grid: CoverageCell[];
  events: ArchitectureEvent[];
  lowBatteryReturn?: boolean;
};

export function tickDroneAgent(
  drone: DroneState,
  grid: CoverageCell[],
  planner: PathPlanner
): DroneTickResult {
  if (drone.status === "failed" || drone.status === "complete") {
    return { drone, grid, events: [] };
  }

  if (drone.status === "returning") {
    const path = validPathOrNewPath(drone, BASE_POINT, planner);
    if (!path) {
      return { drone: { ...drone, status: "complete", path: [] }, grid, events: [] };
    }
    const next = path[0] ?? BASE_POINT;
    const isHome = next.x === BASE_POINT.x && next.y === BASE_POINT.y;
    return {
      drone: {
        ...drone,
        ...next,
        status: isHome ? "complete" : "returning",
        battery: Math.max(0, drone.battery - 0.06),
        path: path.slice(1)
      },
      grid,
      events: []
    };
  }

  if (drone.battery < 14) {
    const event = createEvent("BATTERY_STATUS", "Drone", { droneId: drone.id, battery: drone.battery }, "critical");
    return {
      drone: { ...drone, status: "returning", targetCell: undefined, path: [] },
      grid,
      events: [event],
      lowBatteryReturn: true
    };
  }

  const candidates = grid
    .filter((cell) => cell.assignedDroneId === drone.id && cell.status !== "covered" && cell.status !== "obstacle")
    .map((cell) => ({ x: cell.x, y: cell.y }));
  const planningStartedAt = performance.now();
  const retainedTarget = resolveRetainedTarget(drone, grid);
  const planned =
    retainedTarget && !planner.isBlocked(retainedTarget)
      ? { target: retainedTarget, path: validPathOrNewPath(drone, retainedTarget, planner) }
      : planner.findReachableTarget(drone, candidates);
  const planningLatencyMs = Math.round((performance.now() - planningStartedAt) * 10) / 10;

  if (!planned?.path) {
    return { drone: { ...drone, status: "complete", targetCell: undefined, path: [] }, grid, events: [] };
  }

  const next = planned.path[0] ?? planned.target;
  const reached = next.x === planned.target.x && next.y === planned.target.y;
  const updatedGrid = coverCell(grid, next, drone.id);
  const battery = Math.max(0, drone.battery - 0.08);
  const events = [
    createEvent(
      "TRAJECTORY_CHANGE",
      "Drone",
      { droneId: drone.id, x: next.x, y: next.y, battery, planningLatencyMs },
      "normal",
      "MobileBase"
    )
  ];

  events.push(createEvent("SPRAY_DATA", "Drone", { droneId: drone.id, cell: next }, "normal", "Cloud"));

  return {
    drone: {
      ...drone,
      ...next,
      battery,
      status: "spraying",
      targetCell: reached ? undefined : planned.target,
      path: reached ? [] : planned.path.slice(1)
    },
    grid: updatedGrid,
    events
  };
}

function resolveRetainedTarget(drone: DroneState, grid: CoverageCell[]): GridPoint | undefined {
  const targetCell = drone.targetCell;
  if (!targetCell) return undefined;
  const target = grid.find((cell) => key(cell) === key(targetCell));
  if (!target) return undefined;
  if (target.status === "obstacle") return undefined;
  return targetCell;
}

function validPathOrNewPath(drone: DroneState, target: GridPoint, planner: PathPlanner): GridPoint[] | undefined {
  const cachedPath = drone.path ?? [];
  if (cachedPath.length && cachedPath.every((point) => !planner.isBlocked(point))) {
    return cachedPath;
  }
  return planner.findPath(drone, target);
}

function coverCell(grid: CoverageCell[], point: GridPoint, droneId: string): CoverageCell[] {
  const targetKey = key(point);
  return grid.map((cell) => {
    if (key(cell) !== targetKey || cell.status === "obstacle") return cell;
    return { ...cell, status: "covered", assignedDroneId: droneId };
  });
}
