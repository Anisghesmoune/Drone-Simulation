import { describe, expect, it } from "vitest";
import {
  FLEET_TICK_MS,
  advanceFleetSimulation,
  createFleetOrder,
  createFleetSimulationState,
  dispatchFleetOrder,
  fleetScenarioDefinitions,
  restoreFleetStation,
  setFleetStationOffline,
} from "../layers/cloud-backend-demo/domain/fleetSimulation";

describe("fleet simulation", () => {
  it("auto-dispatches scripted morning-rush orders", () => {
    const transition = advanceFleetSimulation(
      createFleetSimulationState("morning-rush"),
      FLEET_TICK_MS,
    );

    expect(fleetScenarioDefinitions.some((scenario) => scenario.id === "morning-rush")).toBe(true);
    expect(transition.state.orders.length).toBeGreaterThan(0);
    expect(
      transition.state.orders.some((order) => order.status === "in_route"),
    ).toBe(true);
    expect(
      transition.events.some(
        (event) => event.architectureEvent.type === "MISSION_CREATED",
      ),
    ).toBe(true);
  });

  it("marks a dispatched station offline and restores it with a sync event", () => {
    let state = createFleetSimulationState("manual");
    state = createFleetOrder(state, "farm-chiffa", "spraying").state;

    const orderId = state.orders[0].id;
    state = dispatchFleetOrder(state, orderId).state;

    const stationId = state.orders[0].assignedStationId;
    expect(stationId).toBeTruthy();

    const offline = setFleetStationOffline(state, stationId ?? "");
    expect(offline.state.stations.find((station) => station.id === stationId)?.status).toBe("offline");
    expect(offline.state.orders.find((order) => order.id === orderId)?.status).toBe("offline");
    expect(
      offline.events.map((event) => event.architectureEvent.type),
    ).toEqual(["NETWORK_OFFLINE", "LOCAL_CACHE_WRITE"]);

    const restored = restoreFleetStation(offline.state, stationId ?? "");
    expect(restored.state.stations.find((station) => station.id === stationId)?.status).not.toBe("offline");
    expect(
      restored.events.some(
        (event) => event.architectureEvent.type === "CLOUD_SYNC",
      ),
    ).toBe(true);
  });

  it("completes a full dispatch and return cycle", () => {
    let state = createFleetSimulationState("manual");
    state = createFleetOrder(state, "farm-soumaa", "imaging").state;

    const orderId = state.orders[0].id;
    state = dispatchFleetOrder(state, orderId).state;

    for (let tick = 0; tick < 140; tick += 1) {
      state = advanceFleetSimulation(state, FLEET_TICK_MS).state;
    }

    expect(state.orders.find((order) => order.id === orderId)?.status).toBe(
      "completed",
    );
    expect(state.stations.some((station) => station.status === "idle")).toBe(true);
  });
});
