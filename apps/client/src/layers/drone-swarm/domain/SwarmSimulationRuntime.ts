import { HEARTBEAT_INTERVAL_MS, type CoverageCell, type DroneState } from "@daas/shared";
import { EventBusMesh } from "./EventBusMesh";
import {
    emitHeartbeatsAndDetectFailures as coordinatorEmitHeartbeatsAndDetectFailures,
    tickSwarm,
    type RoutedEvent
} from "./SwarmCoordinator";

type RuntimeSnapshot = {
    grid: CoverageCell[];
    drones: DroneState[];
    missionId?: string;
    missionRunning: boolean;
};

type TickUpdate = {
    grid: CoverageCell[];
    drones: DroneState[];
    missionRunning: boolean;
    missionProgress: number;
    score: number;
};

type HeartbeatUpdate = {
    grid: CoverageCell[];
    drones: DroneState[];
};

type SwarmSimulationRuntimeDependencies = {
    getState: () => RuntimeSnapshot;
    applySimulationTick: (update: TickUpdate) => void;
    applyHeartbeatTick: (update: HeartbeatUpdate) => void;
    routeEvents: (routedEvents: RoutedEvent[]) => void;
};

export function createSwarmSimulationRuntime(dependencies: SwarmSimulationRuntimeDependencies) {
    let simulationTimer: number | undefined;
    let heartbeatTimer: number | undefined;
    let pendingFailureIds = new Set<string>();
    const mesh = new EventBusMesh<RoutedEvent>((routed) => routed.event.type);

    mesh.subscribe("*", (event) => dependencies.routeEvents([event]));

    function stop(): void {
        window.clearInterval(simulationTimer);
        window.clearInterval(heartbeatTimer);
    }

    function tickSimulation(): void {
        const state = dependencies.getState();
        const result = tickSwarm({
            grid: state.grid,
            drones: state.drones,
            missionId: state.missionId,
            missionRunning: state.missionRunning,
            pendingFailureIds
        });

        dependencies.applySimulationTick({
            grid: result.grid,
            drones: result.drones,
            missionRunning: result.missionRunning,
            missionProgress: result.missionProgress,
            score: result.score
        });
        mesh.publishMany(result.routedEvents);

        if (!result.missionRunning) {
            stop();
        }
    }

    function emitHeartbeatsAndDetectFailures(): void {
        const state = dependencies.getState();
        const result = coordinatorEmitHeartbeatsAndDetectFailures({
            grid: state.grid,
            drones: state.drones,
            missionId: state.missionId,
            missionRunning: state.missionRunning,
            pendingFailureIds
        });

        pendingFailureIds = new Set(result.pendingFailureIds);
        dependencies.applyHeartbeatTick({ grid: result.grid, drones: result.drones });
        mesh.publishMany(result.routedEvents);
    }

    return {
        start(): void {
            stop();
            simulationTimer = window.setInterval(tickSimulation, 160);
            heartbeatTimer = window.setInterval(emitHeartbeatsAndDetectFailures, HEARTBEAT_INTERVAL_MS);
        },
        pause(): void {
            stop();
        },
        stop,
        reset(): void {
            stop();
            pendingFailureIds.clear();
        },
        markDroneFailed(droneId: string): void {
            pendingFailureIds.add(droneId);
        }
    };
}
