import {
  createEvent,
  type ArchitectureEvent,
  type EventPriority,
} from "@daas/shared";

export type FleetTask = "spraying" | "imaging" | "diagnostics";
export type FleetStationStatus =
  | "idle"
  | "moving"
  | "on_site"
  | "offline"
  | "returning";
export type FleetOrderStatus =
  | "queued"
  | "in_route"
  | "active"
  | "offline"
  | "returning"
  | "completed";
export type FleetScenarioId = "manual" | "morning-rush" | "offline-recovery";

export type FleetMapPoint = {
  id: string;
  name: string;
  x: number;
  y: number;
};

export type RegionalHub = FleetMapPoint & {
  inventory: {
    vans: number;
    drones: number;
    batteries: number;
  };
};

export type ClientFarm = FleetMapPoint & {
  crop: string;
  hectares: number;
  active: boolean;
};

export type FleetStation = FleetMapPoint & {
  status: FleetStationStatus;
  assignedOrderId?: string;
  routeFarmId?: string;
  etaMinutes: number;
  routeProgress: number;
  droneCount: number;
  hubId: string;
  travelDurationMs: number;
  travelElapsedMs: number;
  offlineCacheCount: number;
};

export type FleetOrder = {
  id: string;
  title: string;
  farmId: string;
  task: FleetTask;
  status: FleetOrderStatus;
  progress: number;
  priority: EventPriority;
  assignedStationId?: string;
  requestedAt: number;
  startedAt?: number;
  completedAt?: number;
  serviceDurationMs: number;
  serviceElapsedMs: number;
  reportedMilestones: number[];
};

export type FleetActivityEvent = {
  id: string;
  title: string;
  detail: string;
  architectureEvent: ArchitectureEvent;
};

export type FleetScenarioAction =
  | {
      atMs: number;
      type: "create-order";
      farmId: string;
      task: FleetTask;
      priority?: EventPriority;
    }
  | {
      atMs: number;
      type: "dispatch-next";
    }
  | {
      atMs: number;
      type: "inject-offline";
      stationId: string;
    }
  | {
      atMs: number;
      type: "restore-station";
      stationId: string;
    };

export type FleetScenarioDefinition = {
  id: FleetScenarioId;
  label: string;
  description: string;
  autoDispatch: boolean;
  actions: FleetScenarioAction[];
};

export type FleetSimulationState = {
  hubs: RegionalHub[];
  farms: ClientFarm[];
  stations: FleetStation[];
  orders: FleetOrder[];
  scenarioId: FleetScenarioId;
  scenarioActionIndex: number;
  simulationMs: number;
  nextOrderSequence: number;
  autoDispatch: boolean;
};

export type FleetTransition = {
  state: FleetSimulationState;
  events: FleetActivityEvent[];
};

type StationSeed = {
  id: string;
  name: string;
  droneCount: number;
  hubId: string;
};

type RouteGeometry = {
  start: { x: number; y: number };
  control: { x: number; y: number };
  end: { x: number; y: number };
};

const DEMO_MINUTE_MS = 1500;
const MIN_TRAVEL_MS = 7000;
const MAX_TRAVEL_MS = 18000;
const SERVICE_MILESTONES = [25, 50, 75] as const;

const hubSeeds: RegionalHub[] = [
  {
    id: "hub-blida",
    name: "Blida Central Hub",
    x: 450,
    y: 300,
    inventory: { vans: 6, drones: 18, batteries: 42 },
  },
];

const farmSeeds: ClientFarm[] = [
  {
    id: "farm-mouzaia",
    name: "Mouzaia Citrus Block",
    x: 118,
    y: 362,
    crop: "Citrus",
    hectares: 42,
    active: true,
  },
  {
    id: "farm-chiffa",
    name: "Chiffa Orchard",
    x: 272,
    y: 442,
    crop: "Olives",
    hectares: 35,
    active: true,
  },
  {
    id: "farm-beni-mered",
    name: "Beni Mered Fields",
    x: 430,
    y: 505,
    crop: "Potatoes",
    hectares: 58,
    active: true,
  },
  {
    id: "farm-larbaa",
    name: "Larbaa Seed Farm",
    x: 770,
    y: 132,
    crop: "Wheat",
    hectares: 76,
    active: true,
  },
  {
    id: "farm-soumaa",
    name: "Soumaa North Farm",
    x: 620,
    y: 215,
    crop: "Tomatoes",
    hectares: 29,
    active: false,
  },
  {
    id: "farm-mitidja",
    name: "Mitidja Plain Co-op",
    x: 245,
    y: 205,
    crop: "Mixed",
    hectares: 91,
    active: false,
  },
  {
    id: "farm-boufarik",
    name: "Boufarik Trial Plot",
    x: 640,
    y: 352,
    crop: "Citrus",
    hectares: 38,
    active: true,
  },
];

const stationSeeds: StationSeed[] = [
  {
    id: "van-01",
    name: "Mobile Station 1",
    droneCount: 4,
    hubId: "hub-blida",
  },
  {
    id: "van-02",
    name: "Mobile Station 2",
    droneCount: 3,
    hubId: "hub-blida",
  },
  {
    id: "van-03",
    name: "Mobile Station 3",
    droneCount: 4,
    hubId: "hub-blida",
  },
  {
    id: "van-04",
    name: "Mobile Station 4",
    droneCount: 2,
    hubId: "hub-blida",
  },
];

export const fleetScenarioDefinitions: FleetScenarioDefinition[] = [
  {
    id: "manual",
    label: "Manual Dispatch",
    description:
      "Create and dispatch client orders yourself while the fleet runtime keeps vans moving.",
    autoDispatch: false,
    actions: [],
  },
  {
    id: "morning-rush",
    label: "Morning Rush",
    description:
      "Incoming field requests are queued from the cloud and the mobile base auto-dispatches available stations.",
    autoDispatch: true,
    actions: [
      { atMs: 0, type: "create-order", farmId: "farm-mouzaia", task: "spraying" },
      {
        atMs: 1600,
        type: "create-order",
        farmId: "farm-beni-mered",
        task: "spraying",
      },
      {
        atMs: 3200,
        type: "create-order",
        farmId: "farm-boufarik",
        task: "imaging",
      },
      {
        atMs: 5200,
        type: "create-order",
        farmId: "farm-chiffa",
        task: "diagnostics",
      },
    ],
  },
  {
    id: "offline-recovery",
    label: "Offline Recovery",
    description:
      "A dispatched station loses its backhaul mid-route, caches telemetry locally, and later replays it to the cloud.",
    autoDispatch: true,
    actions: [
      { atMs: 0, type: "create-order", farmId: "farm-larbaa", task: "spraying" },
      { atMs: 1500, type: "create-order", farmId: "farm-soumaa", task: "imaging" },
      { atMs: 4600, type: "inject-offline", stationId: "van-01" },
      { atMs: 8200, type: "restore-station", stationId: "van-01" },
      {
        atMs: 10200,
        type: "create-order",
        farmId: "farm-boufarik",
        task: "spraying",
        priority: "critical",
      },
    ],
  },
];

export const DEFAULT_FLEET_SCENARIO_ID: FleetScenarioId = "morning-rush";
export const FLEET_TICK_MS = 250;

export function createFleetSimulationState(
  scenarioId: FleetScenarioId = DEFAULT_FLEET_SCENARIO_ID,
): FleetSimulationState {
  const hubs = hubSeeds.map((hub) => ({ ...hub }));
  const farms = farmSeeds.map((farm) => ({ ...farm }));
  const stations = stationSeeds.map((station, index) => {
    const hub = hubs.find((item) => item.id === station.hubId) ?? hubs[0];
    const parked = getHubParkingPosition(hub, index);
    return {
      ...station,
      x: parked.x,
      y: parked.y,
      status: "idle" as const,
      etaMinutes: 0,
      routeProgress: 0,
      travelDurationMs: 0,
      travelElapsedMs: 0,
      offlineCacheCount: 0,
    };
  });

  return {
    hubs,
    farms,
    stations,
    orders: [],
    scenarioId,
    scenarioActionIndex: 0,
    simulationMs: 0,
    nextOrderSequence: 101,
    autoDispatch: getScenarioDefinition(scenarioId).autoDispatch,
  };
}

export function createFleetOrder(
  input: FleetSimulationState,
  farmId: string,
  task: FleetTask = "spraying",
  priority: EventPriority = "normal",
): FleetTransition {
  const state = cloneState(input);
  const farm = getFarmById(state, farmId);
  if (!farm) return { state: input, events: [] };

  const order = buildOrder(state, farm, task, priority);
  state.orders = [order, ...state.orders];
  state.nextOrderSequence += 1;

  return {
    state,
    events: [
      createFleetActivityEvent(
        "MISSION_CREATED",
        "Cloud",
        {
          orderId: order.id,
          farmId: farm.id,
          task,
          priority,
        },
        priority,
        "MobileBase",
        `Client order received for ${farm.name}`,
        `${order.title} entered the dispatch queue from the cloud scheduler.`,
      ),
    ],
  };
}

export function dispatchFleetOrder(
  input: FleetSimulationState,
  orderId: string,
  stationId?: string,
): FleetTransition {
  const state = cloneState(input);
  const order = state.orders.find((item) => item.id === orderId);
  if (!order || order.status === "completed") return { state: input, events: [] };

  const station =
    (stationId
      ? state.stations.find(
          (item) => item.id === stationId && item.status === "idle",
        )
      : pickAvailableStation(state)) ?? undefined;
  if (!station) return { state: input, events: [] };

  const farm = getFarmById(state, order.farmId);
  const hub = getHubById(state, station.hubId);
  if (!farm || !hub) return { state: input, events: [] };

  const travelDurationMs = estimateTravelDurationMs(farm, hub);
  const parking = getHubParkingPosition(hub, stationIndex(state, station.id));

  station.x = parking.x;
  station.y = parking.y;
  station.status = "moving";
  station.assignedOrderId = order.id;
  station.routeFarmId = farm.id;
  station.routeProgress = 0;
  station.travelDurationMs = travelDurationMs;
  station.travelElapsedMs = 0;
  station.etaMinutes = calculateEtaMinutes(travelDurationMs);

  order.status = "in_route";
  order.assignedStationId = station.id;

  return {
    state,
    events: [
      createFleetActivityEvent(
        "MQTT_PUBLISH",
        "MQTT",
        { orderId: order.id, stationId: station.id },
        order.priority,
        "MobileBase",
        `${station.name} received a dispatch command`,
        `${order.title} is now assigned and the mobile base is sending the van toward ${farm.name}.`,
      ),
      createFleetActivityEvent(
        "TRAJECTORY_CHANGE",
        "MobileBase",
        { orderId: order.id, stationId: station.id, destinationFarmId: farm.id },
        order.priority,
        "DroneSwarm",
        `${station.name} is rolling out`,
        `${station.droneCount} drones are heading toward ${farm.name} with an estimated arrival in ${station.etaMinutes} demo minutes.`,
      ),
    ],
  };
}

export function dispatchNextAvailableOrder(
  input: FleetSimulationState,
): FleetTransition {
  const queued = [...input.orders]
    .filter((order) => order.status === "queued")
    .sort((left, right) => left.requestedAt - right.requestedAt);
  if (!queued.length) return { state: input, events: [] };
  return dispatchFleetOrder(input, queued[0].id);
}

export function reassignFleetOrder(
  input: FleetSimulationState,
  orderId: string,
  nextStationId?: string,
): FleetTransition {
  const state = cloneState(input);
  const order = state.orders.find((item) => item.id === orderId);
  if (!order || !order.assignedStationId) return { state: input, events: [] };

  const currentStation = state.stations.find(
    (item) => item.id === order.assignedStationId,
  );
  if (currentStation) {
    currentStation.assignedOrderId = undefined;
    currentStation.status = currentStation.status === "offline" ? "offline" : "idle";
    currentStation.routeFarmId = undefined;
    currentStation.routeProgress = 0;
    currentStation.travelDurationMs = 0;
    currentStation.travelElapsedMs = 0;
    currentStation.etaMinutes = 0;
    resetStationPosition(state, currentStation);
  }

  order.assignedStationId = undefined;
  order.status = "queued";

  const dispatched = dispatchFleetOrder(state, orderId, nextStationId);
  if (!dispatched.events.length) return { state: input, events: [] };

  return {
    state: dispatched.state,
    events: [
      createFleetActivityEvent(
        "TRAJECTORY_CHANGE",
        "MobileBase",
        { orderId, previousStationId: currentStation?.id },
        "critical",
        "Cloud",
        `Dispatch rerouted for ${order.title}`,
        `A replacement van is being sent because ${currentStation?.name ?? "the previous station"} can no longer serve the order.`,
      ),
      ...dispatched.events,
    ],
  };
}

export function setFleetStationOffline(
  input: FleetSimulationState,
  stationId: string,
): FleetTransition {
  const state = cloneState(input);
  const station = state.stations.find((item) => item.id === stationId);
  if (!station || station.status === "offline") return { state: input, events: [] };

  station.status = "offline";
  station.offlineCacheCount += 1;
  station.etaMinutes = 0;

  const order = station.assignedOrderId
    ? state.orders.find((item) => item.id === station.assignedOrderId)
    : undefined;
  if (order && order.status !== "completed") {
    order.status = "offline";
  }

  return {
    state,
    events: [
      createFleetActivityEvent(
        "NETWORK_OFFLINE",
        "MobileBase",
        { stationId },
        "critical",
        "Cloud",
        `${station.name} lost backhaul`,
        `The mobile base is now working from its local cache while field operations pause.`,
      ),
      createFleetActivityEvent(
        "LOCAL_CACHE_WRITE",
        "MobileBase",
        { stationId, cachedEvents: station.offlineCacheCount },
        "critical",
        "Cloud",
        `${station.name} is caching telemetry locally`,
        `Mission updates are retained on the van until the radio link recovers.`,
      ),
    ],
  };
}

export function restoreFleetStation(
  input: FleetSimulationState,
  stationId: string,
): FleetTransition {
  const state = cloneState(input);
  const station = state.stations.find((item) => item.id === stationId);
  if (!station || station.status !== "offline") return { state: input, events: [] };

  const order = station.assignedOrderId
    ? state.orders.find((item) => item.id === station.assignedOrderId)
    : undefined;

  if (!order) {
    station.status = "idle";
    resetStationPosition(state, station);
  } else if (order.progress >= 100 || order.status === "returning") {
    station.status = "returning";
    station.etaMinutes = calculateEtaMinutes(
      Math.max(1000, station.travelDurationMs - station.travelElapsedMs),
    );
  } else if (station.routeProgress >= 1 || order.serviceElapsedMs > 0) {
    station.status = "on_site";
    order.status = "active";
    const farm = getFarmById(state, order.farmId);
    if (farm) {
      const staged = getFarmStagingPosition(farm, stationIndex(state, station.id));
      station.x = staged.x;
      station.y = staged.y;
    }
  } else {
    station.status = "moving";
    order.status = "in_route";
    station.etaMinutes = calculateEtaMinutes(
      Math.max(1000, station.travelDurationMs - station.travelElapsedMs),
    );
  }

  const cachedEvents = station.offlineCacheCount;
  station.offlineCacheCount = 0;

  return {
    state,
    events: [
      createFleetActivityEvent(
        "NETWORK_ONLINE",
        "MQTT",
        { stationId },
        "normal",
        "MobileBase",
        `${station.name} rejoined the event bus`,
        `Field connectivity has been restored and live telemetry is flowing again.`,
      ),
      createFleetActivityEvent(
        "CLOUD_SYNC",
        "MobileBase",
        { stationId, replayedEvents: cachedEvents },
        "normal",
        "Cloud",
        `${station.name} replayed cached updates`,
        `Buffered mission telemetry has been synchronized back to the cloud dashboard.`,
      ),
    ],
  };
}

export function advanceFleetSimulation(
  input: FleetSimulationState,
  deltaMs: number,
): FleetTransition {
  let state = cloneState(input);
  let events: FleetActivityEvent[] = [];

  state.simulationMs += deltaMs;

  const scenarioTransition = applyScenarioActions(state);
  state = scenarioTransition.state;
  events = events.concat(scenarioTransition.events);

  if (state.autoDispatch) {
    const autoDispatchTransition = dispatchAllAvailableOrders(state);
    state = autoDispatchTransition.state;
    events = events.concat(autoDispatchTransition.events);
  }

  state.stations.forEach((station) => {
    if (station.status === "moving" || station.status === "returning") {
      const travelEvents = advanceStationTravel(state, station, deltaMs);
      events = events.concat(travelEvents);
      return;
    }

    if (station.status === "on_site" && station.assignedOrderId) {
      const serviceEvents = advanceOnSiteService(state, station, deltaMs);
      events = events.concat(serviceEvents);
    }
  });

  return { state, events };
}

export function getScenarioDefinition(
  scenarioId: FleetScenarioId,
): FleetScenarioDefinition {
  return (
    fleetScenarioDefinitions.find((item) => item.id === scenarioId) ??
    fleetScenarioDefinitions[0]
  );
}

export function getRouteGeometry(
  hub: RegionalHub,
  farm: ClientFarm,
): RouteGeometry {
  const dx = farm.x - hub.x;
  const dy = farm.y - hub.y;
  const length = Math.hypot(dx, dy) || 1;
  const lift = farm.y < hub.y ? -1 : 1;
  const bend = Math.min(86, Math.max(42, length * 0.2));

  return {
    start: { x: hub.x, y: hub.y },
    control: {
      x: (hub.x + farm.x) / 2 + (-dy / length) * bend,
      y: (hub.y + farm.y) / 2 + (dx / length) * bend * lift,
    },
    end: { x: farm.x, y: farm.y },
  };
}

export function pointOnQuadratic(
  route: RouteGeometry,
  t: number,
): { x: number; y: number } {
  const u = 1 - t;
  return {
    x:
      u * u * route.start.x +
      2 * u * t * route.control.x +
      t * t * route.end.x,
    y:
      u * u * route.start.y +
      2 * u * t * route.control.y +
      t * t * route.end.y,
  };
}

function applyScenarioActions(input: FleetSimulationState): FleetTransition {
  let state = cloneState(input);
  let events: FleetActivityEvent[] = [];
  const definition = getScenarioDefinition(state.scenarioId);

  while (state.scenarioActionIndex < definition.actions.length) {
    const action = definition.actions[state.scenarioActionIndex];
    if (action.atMs > state.simulationMs) break;

    state.scenarioActionIndex += 1;

    let transition: FleetTransition;
    switch (action.type) {
      case "create-order":
        transition = createFleetOrder(
          state,
          action.farmId,
          action.task,
          action.priority ?? "normal",
        );
        break;
      case "dispatch-next":
        transition = dispatchNextAvailableOrder(state);
        break;
      case "inject-offline":
        transition = setFleetStationOffline(state, action.stationId);
        break;
      case "restore-station":
        transition = restoreFleetStation(state, action.stationId);
        break;
      default:
        transition = { state, events: [] };
    }

    state = transition.state;
    events = events.concat(transition.events);
  }

  return { state, events };
}

function dispatchAllAvailableOrders(input: FleetSimulationState): FleetTransition {
  let state = cloneState(input);
  let events: FleetActivityEvent[] = [];

  while (hasQueuedOrders(state) && hasIdleStation(state)) {
    const transition = dispatchNextAvailableOrder(state);
    if (!transition.events.length) break;
    state = transition.state;
    events = events.concat(transition.events);
  }

  return { state, events };
}

function advanceStationTravel(
  state: FleetSimulationState,
  station: FleetStation,
  deltaMs: number,
): FleetActivityEvent[] {
  const farm = station.routeFarmId ? getFarmById(state, station.routeFarmId) : undefined;
  const hub = getHubById(state, station.hubId);
  const order = station.assignedOrderId
    ? state.orders.find((item) => item.id === station.assignedOrderId)
    : undefined;
  if (!farm || !hub) return [];

  station.travelElapsedMs = Math.min(
    station.travelDurationMs,
    station.travelElapsedMs + deltaMs,
  );
  station.routeProgress = clamp01(
    station.travelDurationMs === 0
      ? 1
      : station.travelElapsedMs / station.travelDurationMs,
  );
  station.etaMinutes = calculateEtaMinutes(
    Math.max(0, station.travelDurationMs - station.travelElapsedMs),
  );

  const route = getRouteGeometry(hub, farm);
  const point = pointOnQuadratic(
    route,
    station.status === "returning" ? 1 - station.routeProgress : station.routeProgress,
  );
  station.x = point.x;
  station.y = point.y;

  if (station.routeProgress < 1) return [];

  if (station.status === "returning") {
    station.status = "idle";
    station.assignedOrderId = undefined;
    station.routeFarmId = undefined;
    station.travelDurationMs = 0;
    station.travelElapsedMs = 0;
    station.routeProgress = 0;
    station.etaMinutes = 0;
    resetStationPosition(state, station);

    if (order) {
      order.status = "completed";
      order.completedAt = state.simulationMs;
    }

    return [
      createFleetActivityEvent(
        "CLOUD_SYNC",
        "MobileBase",
        { stationId: station.id, orderId: order?.id },
        "normal",
        "Cloud",
        `${station.name} returned to the hub`,
        `Mission results are now visible in the central dashboard and the van is ready for reassignment.`,
      ),
    ];
  }

  station.status = "on_site";
  station.etaMinutes = 0;
  if (order) {
    order.status = "active";
    order.startedAt ??= state.simulationMs;
  }

  const staged = getFarmStagingPosition(farm, stationIndex(state, station.id));
  station.x = staged.x;
  station.y = staged.y;

  return [
    createFleetActivityEvent(
      "MISSION_START",
      "MobileBase",
      { stationId: station.id, orderId: order?.id, farmId: farm.id },
      order?.priority ?? "normal",
      "DroneSwarm",
      `${station.name} reached ${farm.name}`,
      `The local swarm can now launch from the van and begin ${order?.task ?? "field work"}.`,
    ),
  ];
}

function advanceOnSiteService(
  state: FleetSimulationState,
  station: FleetStation,
  deltaMs: number,
): FleetActivityEvent[] {
  const order = station.assignedOrderId
    ? state.orders.find((item) => item.id === station.assignedOrderId)
    : undefined;
  const farm = order ? getFarmById(state, order.farmId) : undefined;
  if (!order || !farm) return [];

  order.serviceElapsedMs = Math.min(
    order.serviceDurationMs,
    order.serviceElapsedMs + deltaMs,
  );
  order.progress = Math.round(
    clamp01(order.serviceElapsedMs / order.serviceDurationMs) * 100,
  );

  const milestoneEvents = SERVICE_MILESTONES.filter(
    (milestone) =>
      order.progress >= milestone && !order.reportedMilestones.includes(milestone),
  ).map((milestone) => {
    order.reportedMilestones = [...order.reportedMilestones, milestone];
    return createFleetActivityEvent(
      "SPRAY_DATA",
      "DroneSwarm",
      { orderId: order.id, farmId: farm.id, progress: milestone },
      order.priority,
      "MobileBase",
      `${farm.name} is ${milestone}% complete`,
      `Coverage telemetry is being aggregated at the mobile base while the van stays on site.`,
    );
  });

  if (order.progress < 100) return milestoneEvents;

  station.status = "returning";
  station.routeProgress = 0;
  station.travelElapsedMs = 0;
  station.travelDurationMs = estimateTravelDurationMs(
    farm,
    getHubById(state, station.hubId) ?? state.hubs[0],
  );
  station.etaMinutes = calculateEtaMinutes(station.travelDurationMs);

  order.status = "returning";

  return [
    ...milestoneEvents,
    createFleetActivityEvent(
      "MISSION_COMPLETED",
      "DroneSwarm",
      { orderId: order.id, farmId: farm.id },
      order.priority,
      "MobileBase",
      `${order.title} finished on site`,
      `The mobile station is recalling drones and returning the payload to the regional hub.`,
    ),
  ];
}

function buildOrder(
  state: FleetSimulationState,
  farm: ClientFarm,
  task: FleetTask,
  priority: EventPriority,
): FleetOrder {
  const id = `mission-${state.nextOrderSequence}`;
  return {
    id,
    title: `${farm.crop} ${taskLabel(task)}`,
    farmId: farm.id,
    task,
    status: "queued",
    progress: 0,
    priority,
    requestedAt: state.simulationMs,
    serviceDurationMs: estimateServiceDurationMs(farm, task),
    serviceElapsedMs: 0,
    reportedMilestones: [],
  };
}

function createFleetActivityEvent(
  type: Parameters<typeof createEvent>[0],
  source: Parameters<typeof createEvent>[1],
  payload: Record<string, unknown>,
  priority: EventPriority,
  target: string,
  title: string,
  detail: string,
): FleetActivityEvent {
  const architectureEvent = createEvent(type, source, payload, priority, target);
  return {
    id: architectureEvent.id,
    title,
    detail,
    architectureEvent,
  };
}

function getFarmById(
  state: FleetSimulationState,
  farmId: string,
): ClientFarm | undefined {
  return state.farms.find((farm) => farm.id === farmId);
}

function getHubById(
  state: FleetSimulationState,
  hubId: string,
): RegionalHub | undefined {
  return state.hubs.find((hub) => hub.id === hubId);
}

function pickAvailableStation(
  state: FleetSimulationState,
): FleetStation | undefined {
  return [...state.stations]
    .filter((station) => station.status === "idle")
    .sort((left, right) => right.droneCount - left.droneCount)[0];
}

function estimateTravelDurationMs(
  farm: ClientFarm,
  hub: RegionalHub,
): number {
  const distance = Math.hypot(farm.x - hub.x, farm.y - hub.y);
  return Math.round(
    Math.min(MAX_TRAVEL_MS, Math.max(MIN_TRAVEL_MS, distance * 26)),
  );
}

function estimateServiceDurationMs(
  farm: ClientFarm,
  task: FleetTask,
): number {
  const multiplier =
    task === "imaging" ? 130 : task === "diagnostics" ? 95 : 180;
  return Math.round(Math.max(9000, Math.min(26000, farm.hectares * multiplier)));
}

function calculateEtaMinutes(remainingMs: number): number {
  if (remainingMs <= 0) return 0;
  return Math.max(1, Math.ceil(remainingMs / DEMO_MINUTE_MS));
}

function getHubParkingPosition(
  hub: RegionalHub,
  index: number,
): { x: number; y: number } {
  const positions = [
    { x: hub.x - 42, y: hub.y + 58 },
    { x: hub.x - 12, y: hub.y + 66 },
    { x: hub.x + 18, y: hub.y + 58 },
    { x: hub.x + 48, y: hub.y + 66 },
  ];
  return positions[index] ?? positions[0];
}

function getFarmStagingPosition(
  farm: ClientFarm,
  index: number,
): { x: number; y: number } {
  const offsets = [
    { x: 26, y: 14 },
    { x: 36, y: 8 },
    { x: 18, y: 26 },
    { x: 30, y: 28 },
  ];
  const offset = offsets[index] ?? offsets[0];
  return { x: farm.x + offset.x, y: farm.y + offset.y };
}

function resetStationPosition(
  state: FleetSimulationState,
  station: FleetStation,
): void {
  const hub = getHubById(state, station.hubId);
  if (!hub) return;
  const parked = getHubParkingPosition(hub, stationIndex(state, station.id));
  station.x = parked.x;
  station.y = parked.y;
}

function hasQueuedOrders(state: FleetSimulationState): boolean {
  return state.orders.some((order) => order.status === "queued");
}

function hasIdleStation(state: FleetSimulationState): boolean {
  return state.stations.some((station) => station.status === "idle");
}

function stationIndex(state: FleetSimulationState, stationId: string): number {
  return Math.max(
    0,
    state.stations.findIndex((station) => station.id === stationId),
  );
}

function taskLabel(task: FleetTask): string {
  if (task === "imaging") return "imaging";
  if (task === "diagnostics") return "diagnostics";
  return "spraying";
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function cloneState(input: FleetSimulationState): FleetSimulationState {
  return {
    ...input,
    hubs: input.hubs.map((hub) => ({
      ...hub,
      inventory: { ...hub.inventory },
    })),
    farms: input.farms.map((farm) => ({ ...farm })),
    stations: input.stations.map((station) => ({ ...station })),
    orders: input.orders.map((order) => ({
      ...order,
      reportedMilestones: [...order.reportedMilestones],
    })),
  };
}