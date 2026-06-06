export const MQTT_TOPICS = {
  SWARM_TELEMETRY: "daas/swarm/telemetry",
  SWARM_IMAGES: "daas/swarm/images",
  MISSION_COMMANDS: "daas/mission/commands",
  ALERTS_CRITICAL: "daas/alerts/critical",
  SWARM_EVENTS: "daas/swarm/events",
  BASE_SYNC_STATUS: "daas/base/sync-status"
} as const;

export type MqttTopic = (typeof MQTT_TOPICS)[keyof typeof MQTT_TOPICS];

export type DaaSEvent =
  | "MISSION_CREATED"
  | "MISSION_START"
  | "MISSION_COMPLETED"
  | "HEARTBEAT_SIGNAL"
  | "BATTERY_STATUS"
  | "SPRAY_DATA"
  | "IMAGE_CAPTURED"
  | "OBSTACLE_DETECTED"
  | "COLLISION_ALERT"
  | "DRONE_FAILURE"
  | "LEADER_ELECTED"
  | "SECTOR_REDISTRIBUTION"
  | "SECTOR_COMPLETED"
  | "COVERAGE_UPDATE"
  | "TRAJECTORY_CHANGE"
  | "NETWORK_OFFLINE"
  | "NETWORK_ONLINE"
  | "NETWORK_DEGRADED"
  | "NETWORK_RESTORED"
  | "PACKET_DROPPED"
  | "LOCAL_CACHE_WRITE"
  | "MQTT_PUBLISH"
  | "CLOUD_SYNC"
  | "SYNC_BATCH";

export type ArchitectureLayer = "Cloud" | "MQTT" | "MobileBase" | "DroneSwarm" | "Drone";
export type EventPriority = "normal" | "critical" | "maximum";

export type ArchitectureEvent = {
  id: string;
  type: DaaSEvent;
  timestamp: number;
  source: ArchitectureLayer;
  target?: string;
  priority: EventPriority;
  payload: Record<string, unknown>;
};

export type MissionStatus = "planned" | "running" | "completed" | "aborted";

export type Mission = {
  id: string;
  fieldColumns: number;
  fieldRows: number;
  status: MissionStatus;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
};

export type MissionCommand = {
  missionId: string;
  command: "START_MISSION" | "RESET_MISSION";
  fieldColumns: number;
  fieldRows: number;
  createdAt: number;
};

export type DroneStatus = "idle" | "moving" | "spraying" | "returning" | "failed" | "complete";

export type DroneState = {
  id: string;
  x: number;
  y: number;
  battery: number;
  status: DroneStatus;
  assignedSectorId?: string;
  lastHeartbeatAt: number;
  isLeader: boolean;
  targetCell?: GridPoint;
  path?: GridPoint[];
};

export type GridPoint = {
  x: number;
  y: number;
};

export type CellStatus = "empty" | "assigned" | "covered" | "obstacle";

export type CoverageCell = GridPoint & {
  status: CellStatus;
  assignedDroneId?: string;
  sectorId?: string;
};

export type Sector = {
  id: string;
  assignedDroneId: string;
  cells: GridPoint[];
};

export type DashboardSnapshot = {
  missions: Mission[];
  telemetryCount: number;
  alertCount: number;
  latestTelemetry: ArchitectureEvent[];
  latestAlerts: ArchitectureEvent[];
  syncBatches: ArchitectureEvent[];
};

export type PublishEnvelope = {
  topic: MqttTopic;
  event: ArchitectureEvent;
};

export const FIELD_COLUMNS = 40;
export const FIELD_ROWS = 25;
export const DRONE_IDS = ["D1", "D2", "D3", "D4"] as const;
export const HEARTBEAT_INTERVAL_MS = 500;
export const HEARTBEAT_TIMEOUT_MS = 1500;
export const OFFLINE_SYNC_BATCH_SIZE = 10;
export const OFFLINE_SYNC_BATCH_DELAY_MS = 500;

export type NetworkConditions = {
  latencyMs: number;
  jitterMs: number;
  packetLossRate: number;
};

export type CircuitState = "closed" | "open" | "half-open";

export function createEvent(
  type: DaaSEvent,
  source: ArchitectureLayer,
  payload: Record<string, unknown> = {},
  priority: EventPriority = "normal",
  target?: string
): ArchitectureEvent {
  return {
    id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    type,
    timestamp: Date.now(),
    source,
    target,
    priority,
    payload
  };
}

export function assertNever(value: never): never {
  throw new Error(`Unhandled value: ${String(value)}`);
}
