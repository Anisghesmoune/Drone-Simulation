import { create } from "zustand";
import { createFleetSimulationRuntime } from "../domain/FleetSimulationRuntime";
import {
  DEFAULT_FLEET_SCENARIO_ID,
  createFleetOrder,
  createFleetSimulationState,
  dispatchFleetOrder,
  dispatchNextAvailableOrder,
  fleetScenarioDefinitions,
  reassignFleetOrder,
  restoreFleetStation,
  setFleetStationOffline,
  type FleetActivityEvent,
  type FleetOrder,
  type FleetScenarioId,
  type FleetSimulationState,
  type FleetStation,
  type FleetTask,
  type RegionalHub,
  type ClientFarm,
  type FleetTransition,
} from "../domain/fleetSimulation";

type FleetState = FleetSimulationState & {
  events: FleetActivityEvent[];
  activeEvent?: FleetActivityEvent;
  initialized: boolean;
  isRunning: boolean;
  initialize: () => void;
  destroy: () => void;
  playScenario: (scenarioId: FleetScenarioId) => void;
  pause: () => void;
  resume: () => void;
  step: () => void;
  reset: () => void;
  toggleAutoDispatch: () => void;
  createOrder: (farmId: string, task?: FleetTask) => void;
  dispatchNextOrder: () => void;
  dispatchOrder: (orderId: string, stationId?: string) => void;
  reassignOrder: (orderId: string, stationId?: string) => void;
  injectOffline: (stationId: string) => void;
  restoreStation: (stationId: string) => void;
};

const initialState = createFleetSimulationState(DEFAULT_FLEET_SCENARIO_ID);

export const useFleetStore = create<FleetState>((set, get) => ({
  ...initialState,
  events: [],
  activeEvent: undefined,
  initialized: false,
  isRunning: false,

  initialize: () => {
    if (get().initialized) return;
    set({ initialized: true, isRunning: false });
    fleetRuntime.start();
  },

  destroy: () => {
    fleetRuntime.stop();
    set({ initialized: false });
  },

  playScenario: (scenarioId) => {
    const next = createFleetSimulationState(scenarioId);
    set({
      ...next,
      events: [],
      activeEvent: undefined,
      isRunning: false,
    });
  },

  pause: () => set({ isRunning: false }),

  resume: () => set({ isRunning: true }),

  step: () => {
    if (get().isRunning) {
      set({ isRunning: false });
    }
    fleetRuntime.step();
  },

  reset: () => {
    const next = createFleetSimulationState(get().scenarioId);
    set({
      ...next,
      events: [],
      activeEvent: undefined,
      isRunning: false,
    });
  },

  toggleAutoDispatch: () => {
    set((state) => ({ autoDispatch: !state.autoDispatch }));
  },

  createOrder: (farmId, task = "spraying") => {
    applyTransition(set, createFleetOrder(getSimulationState(get()), farmId, task));
  },

  dispatchNextOrder: () => {
    applyTransition(set, dispatchNextAvailableOrder(getSimulationState(get())));
  },

  dispatchOrder: (orderId, stationId) => {
    applyTransition(
      set,
      dispatchFleetOrder(getSimulationState(get()), orderId, stationId),
    );
  },

  reassignOrder: (orderId, stationId) => {
    applyTransition(
      set,
      reassignFleetOrder(getSimulationState(get()), orderId, stationId),
    );
  },

  injectOffline: (stationId) => {
    applyTransition(set, setFleetStationOffline(getSimulationState(get()), stationId));
  },

  restoreStation: (stationId) => {
    applyTransition(set, restoreFleetStation(getSimulationState(get()), stationId));
  },
}));

const fleetRuntime = createFleetSimulationRuntime({
  getState: () => ({
    state: getSimulationState(useFleetStore.getState()),
    isRunning: useFleetStore.getState().isRunning,
  }),
  applyTransition: (transition) => {
    applyTransition(useFleetStore.setState, transition);
  },
});

export const fleetScenarioOptions = fleetScenarioDefinitions;
export const useFleetViewModel = useFleetStore;
export { getRouteGeometry, pointOnQuadratic } from "../domain/fleetSimulation";
export type {
  ClientFarm,
  FleetActivityEvent,
  FleetOrder,
  FleetOrderStatus,
  FleetScenarioDefinition,
  FleetScenarioId,
  FleetStation,
  FleetStationStatus,
  FleetTask,
  RegionalHub,
} from "../domain/fleetSimulation";

function getSimulationState(state: FleetState): FleetSimulationState {
  return {
    hubs: state.hubs as RegionalHub[],
    farms: state.farms as ClientFarm[],
    stations: state.stations as FleetStation[],
    orders: state.orders as FleetOrder[],
    scenarioId: state.scenarioId,
    scenarioActionIndex: state.scenarioActionIndex,
    simulationMs: state.simulationMs,
    nextOrderSequence: state.nextOrderSequence,
    autoDispatch: state.autoDispatch,
  };
}

function applyTransition(
  set:
    | typeof useFleetStore.setState
    | ((partial: Partial<FleetState> | ((state: FleetState) => Partial<FleetState>)) => void),
  transition: FleetTransition,
): void {
  if (!transition.events.length && transition.state === undefined) return;
  set((state: FleetState) => ({
    ...transition.state,
    events: [...transition.events, ...state.events].slice(0, 80),
    activeEvent: transition.events[0] ?? state.activeEvent,
  }));
}
