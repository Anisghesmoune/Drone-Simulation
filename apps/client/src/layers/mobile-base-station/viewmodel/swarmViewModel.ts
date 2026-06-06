import { create } from "zustand";
import {
  MQTT_TOPICS,
  createEvent,
  type ArchitectureEvent,
  type CircuitState,
  type CoverageCell,
  type DashboardSnapshot,
  type DroneState,
  type GridPoint,
  type MissionCommand,
  type NetworkConditions,
  type Sector
} from "@daas/shared";
import { baseStationMqtt } from "../../communication/services/mqttClient";
import { clearQueue, queuedCount } from "../../communication/services/offlineQueue";
import { createMission, getDashboard, getHealth, resetBackendDemo } from "../../communication/services/api";
import { createDrones, createGrid } from "../../drone-swarm/domain/simulation";
import {
  placeObstacle,
  type RoutedEvent
} from "../../drone-swarm/domain/SwarmCoordinator";
import { createSwarmSimulationRuntime } from "../../drone-swarm/domain/SwarmSimulationRuntime";
import { BaseStationEventRouter, CLEAR_NETWORK_CONDITIONS } from "../model/BaseStationEventRouter";
import { prepareMissionStart } from "../model/missionOrchestrator";
import { runSwarmScenario } from "../model/scenarioScripts";

type SyncStatus = "idle" | "offline" | "syncing" | "synced";
type MqttSessionStatus = "disconnected" | "connecting" | "connected" | "reconnecting";

type SwarmState = {
  grid: CoverageCell[];
  sectors: Sector[];
  drones: DroneState[];
  events: ArchitectureEvent[];
  missionId?: string;
  missionRunning: boolean;
  missionPaused: boolean;
  missionProgress: number;
  score: number;
  activeLayer?: string;
  mqttConnected: boolean;
  mqttSessionStatus: MqttSessionStatus;
  circuitState: CircuitState;
  backendOnline: boolean;
  cacheCount: number;
  syncBatchCount: number;
  syncStatus: SyncStatus;
  networkConditions: NetworkConditions;
  dashboard?: DashboardSnapshot;
  selectedScenario: string;
  obstaclePlacementEnabled: boolean;
  initialize: () => void;
  startMissionFromCloud: () => Promise<void>;
  receiveMissionCommand: (command: MissionCommand) => void;
  pauseMission: () => void;
  resumeMission: () => void;
  failDrone: (droneId: string) => void;
  addObstacle: () => void;
  toggleObstaclePlacement: () => void;
  placeObstacleAt: (point: GridPoint) => void;
  toggleNetwork: () => void;
  toggleNetworkDegradation: () => void;
  resetDemo: () => Promise<void>;
  runScenario: (scenario: string) => void;
  refreshDashboard: () => Promise<void>;
  emitLocalEvent: (event: ArchitectureEvent) => void;
};

let dashboardTimer: number | undefined;

export const useSwarmStore = create<SwarmState>((set, get) => ({
  grid: createGrid(),
  sectors: [],
  drones: createDrones(),
  events: [],
  missionRunning: false,
  missionPaused: false,
  missionProgress: 0,
  score: 0,
  mqttConnected: false,
  mqttSessionStatus: "disconnected",
  circuitState: "closed",
  backendOnline: false,
  cacheCount: 0,
  syncBatchCount: 0,
  syncStatus: "idle",
  networkConditions: CLEAR_NETWORK_CONDITIONS,
  selectedScenario: "Manual",
  obstaclePlacementEnabled: false,

  initialize: () => {
    baseStationMqtt.connect({
      onStatus: (connected) => set({ mqttConnected: connected, syncStatus: connected ? "synced" : "offline" }),
      onSessionStatus: (mqttSessionStatus) => set({ mqttSessionStatus }),
      onCircuitState: (circuitState) => set({ circuitState }),
      onMessage: (topic, event) => {
        get().emitLocalEvent(createEvent("MQTT_PUBLISH", "MQTT", { topic, eventId: event.id }, "normal"));
        if (topic === MQTT_TOPICS.MISSION_COMMANDS) {
          get().receiveMissionCommand(event.payload as MissionCommand);
        }
      },
      onCacheCount: (count) => set({ cacheCount: count, syncStatus: count > 0 ? "syncing" : "synced" }),
      onSyncBatch: () => set((state) => ({ syncBatchCount: state.syncBatchCount + 1 })),
      onLocalEvent: (event) => get().emitLocalEvent(event)
    });

    void getHealth()
      .then(() => set({ backendOnline: true }))
      .catch(() => set({ backendOnline: false }));
    void queuedCount().then((cacheCount) => set({ cacheCount }));
    void get().refreshDashboard();
    window.clearInterval(dashboardTimer);
    dashboardTimer = window.setInterval(() => void get().refreshDashboard(), 2000);
  },

  startMissionFromCloud: async () => {
    get().emitLocalEvent(createEvent("MISSION_CREATED", "Cloud", {}, "normal", "MobileBase"));
    await createMission();
    await get().refreshDashboard();
  },

  receiveMissionCommand: (command) => {
    const mission = prepareMissionStart(command, get().grid);

    swarmRuntime.reset();
    set({
      missionId: mission.missionId,
      missionRunning: true,
      missionPaused: false,
      sectors: mission.sectors,
      grid: mission.grid,
      drones: mission.drones,
      missionProgress: 0,
      score: 0
    });
    get().emitLocalEvent(mission.event);
    swarmRuntime.start();
  },

  pauseMission: () => {
    const state = get();
    if (!state.missionRunning || state.missionPaused) return;
    swarmRuntime.pause();
    set({ missionPaused: true });
  },

  resumeMission: () => {
    const state = get();
    if (!state.missionRunning || !state.missionPaused) return;
    swarmRuntime.start();
    set({ missionPaused: false });
  },

  failDrone: (droneId) => {
    swarmRuntime.markDroneFailed(droneId);
    set((state) => ({
      drones: state.drones.map((drone) =>
        drone.id === droneId ? { ...drone, status: "failed", isLeader: false } : drone
      )
    }));
  },

  addObstacle: () => {
    const state = get();
    const candidates = state.grid.filter((cell) => cell.status !== "covered" && cell.status !== "obstacle");
    const cell = candidates[Math.floor(Math.random() * candidates.length)];
    if (!cell) return;
    get().placeObstacleAt(cell);
  },

  toggleObstaclePlacement: () => {
    set((state) => ({ obstaclePlacementEnabled: !state.obstaclePlacementEnabled }));
  },

  placeObstacleAt: (point) => {
    const state = get();
    const grid = placeObstacle(state.grid, point);
    set({ grid });
    const event = createEvent(
      "OBSTACLE_DETECTED",
      "DroneSwarm",
      { x: point.x, y: point.y, reactionBudgetMs: 50 },
      "critical"
    );
    eventRouter.routeMany([{ event }]);
  },

  toggleNetwork: () => {
    if (get().mqttConnected) {
      baseStationMqtt.disconnect();
      set({ syncStatus: "offline" });
    } else {
      baseStationMqtt.reconnect();
      set({ syncStatus: "syncing" });
    }
  },

  toggleNetworkDegradation: () => {
    const degraded = get().networkConditions.packetLossRate > 0 || get().networkConditions.latencyMs > 0;
    const next = degraded
      ? CLEAR_NETWORK_CONDITIONS
      : { latencyMs: 250, jitterMs: 120, packetLossRate: 0.15 };

    set({ networkConditions: next });
    get().emitLocalEvent(
      createEvent(
        degraded ? "NETWORK_RESTORED" : "NETWORK_DEGRADED",
        "MobileBase",
        next,
        degraded ? "normal" : "critical",
        "MQTT"
      )
    );
  },

  resetDemo: async () => {
    swarmRuntime.reset();
    await clearQueue();
    await resetBackendDemo().catch(() => undefined);
    set({
      grid: createGrid(),
      sectors: [],
      drones: createDrones(),
      events: [],
      missionId: undefined,
      missionRunning: false,
      missionPaused: false,
      missionProgress: 0,
      score: 0,
      activeLayer: undefined,
      cacheCount: 0,
      syncBatchCount: 0,
      syncStatus: get().mqttConnected ? "synced" : "offline",
      networkConditions: CLEAR_NETWORK_CONDITIONS,
      selectedScenario: "Manual",
      obstaclePlacementEnabled: false
    });
    await get().refreshDashboard();
  },

  runScenario: (scenario) => {
    runSwarmScenario(scenario, {
      resetDemo: get().resetDemo,
      startMissionFromCloud: get().startMissionFromCloud,
      toggleNetwork: get().toggleNetwork,
      failDrone: get().failDrone,
      addObstacle: get().addObstacle,
      placeObstacleAt: get().placeObstacleAt,
      selectScenario: (selectedScenario) => set({ selectedScenario })
    });
  },

  refreshDashboard: async () => {
    try {
      const dashboard = await getDashboard();
      set({ dashboard, backendOnline: true });
    } catch {
      set({ backendOnline: false });
    }
  },

  emitLocalEvent: (event) => {
    set((state) => ({
      events: [event, ...state.events].slice(0, 150),
      activeLayer: event.source
    }));
  }
}));

const swarmRuntime = createSwarmSimulationRuntime({
  getState: () => {
    const state = useSwarmStore.getState();
    return {
      grid: state.grid,
      drones: state.drones,
      missionId: state.missionId,
      missionRunning: state.missionRunning
    };
  },
  applySimulationTick: (update) => {
    useSwarmStore.setState((state) => ({
      ...update,
      missionPaused: update.missionRunning ? state.missionPaused : false,
    }));
  },
  applyHeartbeatTick: (update) => {
    useSwarmStore.setState(update);
  },
  routeEvents
});

const eventRouter = new BaseStationEventRouter({
  emitLocalEvent: (event) => useSwarmStore.getState().emitLocalEvent(event),
  getNetworkConditions: () => useSwarmStore.getState().networkConditions,
  publish: (topic, event, qos) => baseStationMqtt.publish(topic, event, qos)
});

function routeEvents(routedEvents: RoutedEvent[]): void {
  eventRouter.routeMany(routedEvents);
}

export { isBaseFootprint } from "../../drone-swarm/domain/simulation";
export const useSwarmViewModel = useSwarmStore;
