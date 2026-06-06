import {
  FLEET_TICK_MS,
  advanceFleetSimulation,
  type FleetSimulationState,
  type FleetTransition,
} from "./fleetSimulation";

type RuntimeSnapshot = {
  state: FleetSimulationState;
  isRunning: boolean;
};

type FleetSimulationRuntimeDependencies = {
  getState: () => RuntimeSnapshot;
  applyTransition: (transition: FleetTransition) => void;
};

export function createFleetSimulationRuntime(
  dependencies: FleetSimulationRuntimeDependencies,
) {
  let timer: number | undefined;

  function tick(): void {
    const snapshot = dependencies.getState();
    if (!snapshot.isRunning) return;
    dependencies.applyTransition(
      advanceFleetSimulation(snapshot.state, FLEET_TICK_MS),
    );
  }

  return {
    start(): void {
      this.stop();
      timer = window.setInterval(tick, FLEET_TICK_MS);
    },
    stop(): void {
      window.clearInterval(timer);
    },
    step(): void {
      const snapshot = dependencies.getState();
      dependencies.applyTransition(
        advanceFleetSimulation(snapshot.state, FLEET_TICK_MS),
      );
    },
  };
}