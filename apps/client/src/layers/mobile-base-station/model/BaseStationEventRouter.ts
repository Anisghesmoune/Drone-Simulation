import {
  MQTT_TOPICS,
  createEvent,
  type ArchitectureEvent,
  type MqttTopic,
  type NetworkConditions
} from "@daas/shared";
import type { RoutedEvent } from "../../drone-swarm/domain/SwarmCoordinator";

export const CLEAR_NETWORK_CONDITIONS: NetworkConditions = {
  latencyMs: 0,
  jitterMs: 0,
  packetLossRate: 0
};

type BaseStationEventRouterDependencies = {
  emitLocalEvent: (event: ArchitectureEvent) => void;
  publish: (topic: MqttTopic, event: ArchitectureEvent, qos: 0 | 1 | 2) => Promise<void>;
  getNetworkConditions: () => NetworkConditions;
};

export class BaseStationEventRouter {
  constructor(private readonly dependencies: BaseStationEventRouterDependencies) {}

  routeMany(events: RoutedEvent[]): void {
    events.forEach((event) => {
      void this.route(event);
    });
  }

  async route(routed: RoutedEvent): Promise<void> {
    this.dependencies.emitLocalEvent(routed.event);

    const dropped = await this.waitForNetworkWindow(routed.event);
    if (dropped) return;

    await this.dependencies.publish(
      routed.topic ?? MQTT_TOPICS.SWARM_TELEMETRY,
      routed.event,
      routed.qos ?? 1
    );
  }

  private async waitForNetworkWindow(event: ArchitectureEvent): Promise<boolean> {
    const conditions = this.dependencies.getNetworkConditions();
    const latency = conditions.latencyMs + Math.random() * conditions.jitterMs;

    if (latency > 0) {
      await delay(latency);
    }

    if (conditions.packetLossRate > 0 && Math.random() < conditions.packetLossRate) {
      this.dependencies.emitLocalEvent(
        createEvent(
          "PACKET_DROPPED",
          "MQTT",
          { eventId: event.id, eventType: event.type, packetLossRate: conditions.packetLossRate },
          event.priority,
          event.target
        )
      );
      return true;
    }

    return false;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
