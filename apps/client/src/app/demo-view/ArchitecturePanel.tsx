import type { ArchitectureEvent, DaaSEvent } from "@daas/shared";
import { Cloud, Database, RadioTower, Router, Send } from "lucide-react";
import { useSwarmStore } from "../../layers/mobile-base-station/viewmodel/swarmViewModel";

const layers = [
  {
    id: "Cloud",
    label: "Cloud Backend",
    detail: "Layered + SQLite",
    icon: Cloud,
  },
  {
    id: "MQTT",
    label: "MQTT Broker",
    detail: "Aedes topics",
    icon: RadioTower,
  },
  {
    id: "MobileBase",
    label: "Mobile Base",
    detail: "MVVM + cache",
    icon: Database,
  },
  { id: "DroneSwarm", label: "Drone Swarm", detail: "P2P mesh", icon: Router },
  { id: "Drone", label: "Drone Node", detail: "heartbeat/events", icon: Send },
];

type ArchitecturePanelProps = {
  variant?: "stacked" | "compact";
};

export function ArchitecturePanel({
  variant = "stacked",
}: ArchitecturePanelProps) {
  const activeLayer = useSwarmStore((state) => state.activeLayer);
  const mqttSessionStatus = useSwarmStore((state) => state.mqttSessionStatus);
  const cacheCount = useSwarmStore((state) => state.cacheCount);
  const selectedScenario = useSwarmStore((state) => state.selectedScenario);
  const missionRunning = useSwarmStore((state) => state.missionRunning);
  const missionPaused = useSwarmStore((state) => state.missionPaused);
  const events = useSwarmStore((state) => state.events);
  const compact = variant === "compact";
  const activeEvent = events.find((event) => headlineEvents.has(event.type));
  const activity = activeEvent
    ? describeActivity(activeEvent)
    : describeIdleActivity(selectedScenario, missionRunning, missionPaused);
  const badgeTone =
    activeEvent?.priority === "critical"
      ? "border-red-300 bg-red-50 text-red-800"
      : "border-sky-300 bg-sky-50 text-sky-800";

  return (
    <section className="panel p-3">
      <h2 className="panel-title mb-3">Architecture Activity</h2>
      <div className={compact ? "grid gap-2 md:grid-cols-5" : "space-y-2"}>
        {layers.map((layer) => {
          const Icon = layer.icon;
          const active = activeLayer === layer.id;
          return (
            <div
              key={layer.id}
              className={`flex items-center gap-3 border p-2 ${
                active
                  ? "border-sky-500 bg-sky-50"
                  : "border-stone-300 bg-[#fffef6]"
              }`}
            >
              <Icon
                size={17}
                className={active ? "text-sky-700" : "text-stone-500"}
              />
              <div className="min-w-0">
                <div className="truncate text-sm font-black text-stone-900">
                  {layer.label}
                </div>
                <div className="text-xs font-semibold text-stone-500">
                  {layer.id === "MQTT"
                    ? `session ${mqttSessionStatus}`
                    : layer.id === "MobileBase"
                      ? `cache ${cacheCount}`
                      : layer.detail}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <section className="mt-3 grid gap-3 border border-stone-300 bg-[#fffef6] p-3 md:grid-cols-[210px_1fr]">
        <div>
          <div className="panel-title">Live Activity</div>
          <div className="mt-1 text-sm font-black text-stone-950">
            {activity.title}
          </div>
          <div
            className={`mt-2 inline-flex border px-2 py-1 text-[11px] font-black uppercase tracking-wide ${badgeTone}`}
          >
            {activity.badge}
          </div>
        </div>
        <div className="flex min-w-0 items-center border border-stone-300 bg-[#fbfaf0] px-3 py-2 text-sm font-bold leading-snug text-stone-700">
          {activity.detail}
        </div>
      </section>
    </section>
  );
}

const headlineEvents = new Set<DaaSEvent>([
  "MISSION_CREATED",
  "MISSION_START",
  "MISSION_COMPLETED",
  "BATTERY_STATUS",
  "OBSTACLE_DETECTED",
  "DRONE_FAILURE",
  "LEADER_ELECTED",
  "SECTOR_REDISTRIBUTION",
  "COVERAGE_UPDATE",
  "NETWORK_OFFLINE",
  "NETWORK_ONLINE",
  "NETWORK_DEGRADED",
  "NETWORK_RESTORED",
  "PACKET_DROPPED",
  "CLOUD_SYNC",
]);

function describeActivity(event: ArchitectureEvent): {
  title: string;
  detail: string;
  badge: string;
} {
  switch (event.type) {
    case "MISSION_CREATED":
      return {
        title: "Mission queued from cloud",
        detail:
          "The cloud backend issued a new field command and the mobile base is preparing the swarm.",
        badge: "Mission Created",
      };
    case "MISSION_START":
      return {
        title: "Swarm mission launched",
        detail:
          "Mission controls have been pushed to the drone swarm and sector execution is underway.",
        badge: "Mission Start",
      };
    case "MISSION_COMPLETED":
      return {
        title: "Coverage finished",
        detail:
          "The assigned field area has been completed and the mission has returned a final progress snapshot.",
        badge: "Mission Completed",
      };
    case "BATTERY_STATUS": {
      const droneId = readString(event.payload.droneId, "A drone");
      const battery = readNumber(event.payload.battery);
      return {
        title: `${droneId} is returning to base`,
        detail: `${droneId} dropped to ${battery}% battery and has been removed from extra work until it can land safely.`,
        badge: "Battery Status",
      };
    }
    case "OBSTACLE_DETECTED": {
      const x = readNumber(event.payload.x);
      const y = readNumber(event.payload.y);
      return {
        title: "Obstacle merged into coverage map",
        detail: `A new obstacle was added at (${x}, ${y}), and the swarm will route around it on the next planning tick.`,
        badge: "Obstacle Detected",
      };
    }
    case "DRONE_FAILURE": {
      const droneId = readString(event.payload.droneId, "A drone");
      return {
        title: `${droneId} dropped from the swarm`,
        detail: `The coordinator marked ${droneId} as failed and started redistribution for its unfinished coverage.`,
        badge: "Drone Failure",
      };
    }
    case "LEADER_ELECTED":
      return {
        title: "Temporary leader elected",
        detail:
          "The swarm selected a new leader so coordination and failover routing can continue without the previous node.",
        badge: "Leader Elected",
      };
    case "SECTOR_REDISTRIBUTION": {
      const droneId = readString(event.payload.droneId, "A drone");
      return {
        title: "Unfinished sector reassigned",
        detail: `Only the remaining work from ${droneId} was redistributed to drones that still have usable reserve for safe return.`,
        badge: "Sector Redistribution",
      };
    }
    case "COVERAGE_UPDATE": {
      const completed = readNumber(event.payload.completed);
      const active = readNumber(event.payload.active);
      const uncovered = readNumber(event.payload.uncovered);
      return {
        title: "Shared coverage map refreshed",
        detail: `${completed} cells are complete, ${uncovered} still need treatment, and ${active} drones are actively moving or spraying.`,
        badge: "Coverage Update",
      };
    }
    case "NETWORK_OFFLINE":
      return {
        title: "MQTT session offline",
        detail:
          "The mobile base has switched to local buffering until the broker connection is restored.",
        badge: "Network Offline",
      };
    case "NETWORK_ONLINE":
      return {
        title: "MQTT session restored",
        detail:
          "The broker connection is back and buffered swarm events can flow upstream again.",
        badge: "Network Online",
      };
    case "NETWORK_DEGRADED": {
      const latency = readNumber(event.payload.latencyMs);
      const loss = readRawNumber(event.payload.packetLossRate);
      return {
        title: "Degraded link simulation enabled",
        detail: `The base station is injecting about ${latency} ms latency and ${Math.round(loss * 100)}% packet loss before MQTT publish.`,
        badge: "Network Degraded",
      };
    }
    case "NETWORK_RESTORED":
      return {
        title: "Link conditions cleared",
        detail:
          "The simulated network degradation knobs are back to clear-link delivery.",
        badge: "Network Restored",
      };
    case "PACKET_DROPPED":
      return {
        title: "Simulated packet dropped",
        detail:
          "The degraded-link model dropped one outbound architecture event before it reached MQTT.",
        badge: "Packet Dropped",
      };
    case "CLOUD_SYNC":
      return {
        title: "Cloud sync resumed",
        detail:
          "Cached field updates are syncing back to the backend after the network interruption.",
        badge: "Cloud Sync",
      };
    default:
      return {
        title: event.type.replaceAll("_", " "),
        detail: `${event.source}${event.target ? ` -> ${event.target}` : ""} event recorded in the architecture timeline.`,
        badge: event.type.replaceAll("_", " "),
      };
  }
}

function describeIdleActivity(
  selectedScenario: string,
  missionRunning: boolean,
  missionPaused: boolean,
): { title: string; detail: string; badge: string } {
  if (missionPaused) {
    return {
      title: "Mission paused",
      detail:
        "The swarm timers are halted. You can continue the mission, place new obstacles, or inspect the current coverage state.",
      badge: "Paused",
    };
  }

  if (missionRunning) {
    return {
      title: "Mission in progress",
      detail:
        "Drones are covering their assigned sectors and pushing architecture updates through the local swarm pipeline.",
      badge: "Live",
    };
  }

  if (selectedScenario !== "Manual") {
    return {
      title: `${selectedScenario} ready`,
      detail:
        "Start the mission to play this scenario through the mobile base, MQTT session, and drone swarm layers.",
      badge: "Scenario Ready",
    };
  }

  return {
    title: "Awaiting mission start",
    detail:
      "Start a mission, place an obstacle, or trigger a scenario to populate the shared architecture timeline.",
    badge: "Standby",
  };
}

function readString(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function readNumber(value: unknown): number {
  return typeof value === "number" ? Math.round(value) : 0;
}

function readRawNumber(value: unknown): number {
  return typeof value === "number" ? value : 0;
}
