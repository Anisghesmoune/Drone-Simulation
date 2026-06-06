import type { ArchitectureLayer, DaaSEvent, EventPriority } from "@daas/shared";

export type MobileStationStatus = "online" | "offline" | "moving" | "returning";
export type FleetMissionStatus = "scheduled" | "in_route" | "active" | "offline" | "returning";
export type FleetTask = "spraying" | "imaging" | "returning";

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

export type MobileStation = FleetMapPoint & {
  status: MobileStationStatus;
  assignedMissionId?: string;
  destinationFarmId?: string;
  etaMinutes?: number;
  routeProgress?: number;
  droneCount: number;
  hubId: string;
};

export type FleetMission = {
  id: string;
  title: string;
  farmId: string;
  stationId: string;
  task: FleetTask;
  status: FleetMissionStatus;
  progress: number;
};

export type FleetScenarioEvent = {
  id: string;
  atMs: number;
  type: DaaSEvent;
  source: ArchitectureLayer;
  target?: ArchitectureLayer;
  priority: EventPriority;
  title: string;
  detail: string;
  missionId?: string;
};

export const regionalHubs: RegionalHub[] = [
  {
    id: "hub-blida",
    name: "Blida Central Hub",
    x: 450,
    y: 300,
    inventory: { vans: 6, drones: 18, batteries: 42 }
  }
];

export const clientFarms: ClientFarm[] = [
  { id: "farm-mouzaia", name: "Mouzaia Citrus Block", x: 118, y: 362, crop: "Citrus", hectares: 42, active: true },
  { id: "farm-chiffa", name: "Chiffa Orchard", x: 272, y: 442, crop: "Olives", hectares: 35, active: true },
  { id: "farm-beni-mered", name: "Beni Mered Fields", x: 430, y: 505, crop: "Potatoes", hectares: 58, active: true },
  { id: "farm-larbaa", name: "Larbaa Seed Farm", x: 770, y: 132, crop: "Wheat", hectares: 76, active: true },
  { id: "farm-soumaa", name: "Soumaa North Farm", x: 620, y: 215, crop: "Tomatoes", hectares: 29, active: false },
  { id: "farm-mitidja", name: "Mitidja Plain Co-op", x: 245, y: 205, crop: "Mixed", hectares: 91, active: false },
  { id: "farm-boufarik", name: "Boufarik Trial Plot", x: 640, y: 352, crop: "Citrus", hectares: 38, active: true }
];

export const mobileStations: MobileStation[] = [
  {
    id: "van-01",
    name: "Mobile Station 1",
    x: 135,
    y: 300,
    status: "online",
    assignedMissionId: "mission-101",
    destinationFarmId: "farm-mouzaia",
    etaMinutes: 0,
    routeProgress: 0.98,
    droneCount: 4,
    hubId: "hub-blida"
  },
  {
    id: "van-02",
    name: "Mobile Station 2",
    x: 705,
    y: 515,
    status: "offline",
    assignedMissionId: "mission-102",
    destinationFarmId: "farm-larbaa",
    routeProgress: 0.78,
    droneCount: 3,
    hubId: "hub-blida"
  },
  {
    id: "van-03",
    name: "Mobile Station 3",
    x: 405,
    y: 185,
    status: "moving",
    assignedMissionId: "mission-103",
    destinationFarmId: "farm-beni-mered",
    etaMinutes: 18,
    routeProgress: 0.42,
    droneCount: 4,
    hubId: "hub-blida"
  },
  {
    id: "van-04",
    name: "Mobile Station 4",
    x: 590,
    y: 430,
    status: "returning",
    assignedMissionId: "mission-104",
    destinationFarmId: "hub-blida",
    etaMinutes: 11,
    routeProgress: 0.38,
    droneCount: 2,
    hubId: "hub-blida"
  }
];

export const fleetMissions: FleetMission[] = [
  {
    id: "mission-101",
    title: "Citrus spraying",
    farmId: "farm-mouzaia",
    stationId: "van-01",
    task: "spraying",
    status: "active",
    progress: 62
  },
  {
    id: "mission-102",
    title: "Wheat treatment",
    farmId: "farm-larbaa",
    stationId: "van-02",
    task: "spraying",
    status: "offline",
    progress: 37
  },
  {
    id: "mission-103",
    title: "Potato field dispatch",
    farmId: "farm-beni-mered",
    stationId: "van-03",
    task: "spraying",
    status: "in_route",
    progress: 0
  },
  {
    id: "mission-104",
    title: "Boufarik drone recovery",
    farmId: "farm-boufarik",
    stationId: "van-04",
    task: "returning",
    status: "returning",
    progress: 100
  }
];

export const fleetScenarioEvents: FleetScenarioEvent[] = [
  {
    id: "fleet-dispatch",
    atMs: 0,
    type: "MISSION_CREATED",
    source: "Cloud",
    target: "MobileBase",
    priority: "normal",
    title: "Cloud dispatch",
    detail: "Central hub schedules four farm missions and assigns mobile stations.",
    missionId: "mission-103"
  },
  {
    id: "fleet-mqtt",
    atMs: 3200,
    type: "MQTT_PUBLISH",
    source: "MQTT",
    target: "MobileBase",
    priority: "normal",
    title: "MQTT fanout",
    detail: "Mission commands and telemetry events move through the broker topic layer.",
    missionId: "mission-103"
  },
  {
    id: "fleet-offline",
    atMs: 6400,
    type: "LOCAL_CACHE_WRITE",
    source: "MobileBase",
    target: "Cloud",
    priority: "critical",
    title: "Offline station cache",
    detail: "Mobile Station 2 loses backhaul near Larbaa, so telemetry is retained locally.",
    missionId: "mission-102"
  },
  {
    id: "fleet-active-swarm",
    atMs: 9600,
    type: "SPRAY_DATA",
    source: "DroneSwarm",
    target: "MobileBase",
    priority: "normal",
    title: "Farm swarm telemetry",
    detail: "Drone coverage updates continue locally while the mobile base aggregates progress.",
    missionId: "mission-101"
  },
  {
    id: "fleet-sync",
    atMs: 12800,
    type: "CLOUD_SYNC",
    source: "MobileBase",
    target: "Cloud",
    priority: "normal",
    title: "Cloud sync recovery",
    detail: "Cached mobile-station events replay to the backend dashboard after reconnect.",
    missionId: "mission-102"
  }
];

export const FLEET_SCENARIO_DURATION_MS = 16000;

export function getFleetScenarioEvent(elapsedMs: number): FleetScenarioEvent {
  const time = elapsedMs % FLEET_SCENARIO_DURATION_MS;
  return [...fleetScenarioEvents].reverse().find((event) => time >= event.atMs) ?? fleetScenarioEvents[0];
}

export function getFarmById(id: string): ClientFarm | undefined {
  return clientFarms.find((farm) => farm.id === id);
}

export function getHubById(id: string): RegionalHub | undefined {
  return regionalHubs.find((hub) => hub.id === id);
}

export function getStationById(id: string): MobileStation | undefined {
  return mobileStations.find((station) => station.id === id);
}

export function getMissionById(id: string): FleetMission | undefined {
  return fleetMissions.find((mission) => mission.id === id);
}

export function getOfflineStations(): MobileStation[] {
  return mobileStations.filter((station) => station.status === "offline");
}

export function getMovingStationsWithEta(): MobileStation[] {
  return mobileStations.filter(
    (station) => (station.status === "moving" || station.status === "returning") && Boolean(station.destinationFarmId) && typeof station.etaMinutes === "number"
  );
}

export function getMissionContext(mission: FleetMission): {
  mission: FleetMission;
  farm: ClientFarm;
  station: MobileStation;
} {
  const farm = getFarmById(mission.farmId);
  const station = getStationById(mission.stationId);
  if (!farm || !station) {
    throw new Error(`Invalid fleet mission links for ${mission.id}`);
  }
  return { mission, farm, station };
}
