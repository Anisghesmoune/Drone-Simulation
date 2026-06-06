import mqtt, { type MqttClient } from "mqtt";
import { MQTT_TOPICS, type ArchitectureEvent, type MqttTopic } from "@daas/shared";
import type { EventRepository } from "../repositories/eventRepository.js";
import type { MissionRepository } from "../repositories/missionRepository.js";

export class MqttSubscriber {
  private client?: MqttClient;

  constructor(
    private readonly events: EventRepository,
    private readonly missions: MissionRepository
  ) {}

  connect(url: string): Promise<void> {
    this.client = mqtt.connect(url, { clientId: `cloud-subscriber-${Date.now()}` });

    this.client.on("message", (topic, payload) => {
      this.handleMessage(topic as MqttTopic, payload.toString());
    });

    return new Promise((resolve, reject) => {
      this.client?.once("connect", () => {
        this.client?.subscribe(
          [
            MQTT_TOPICS.SWARM_TELEMETRY,
            MQTT_TOPICS.ALERTS_CRITICAL,
            MQTT_TOPICS.SWARM_EVENTS,
            MQTT_TOPICS.BASE_SYNC_STATUS,
            MQTT_TOPICS.SWARM_IMAGES
          ],
          { qos: 1 },
          (error) => {
            if (error) reject(error);
            else resolve();
          }
        );
      });
      this.client?.once("error", reject);
    });
  }

  handleMessage(topic: MqttTopic, rawPayload: string): void {
    const event = JSON.parse(rawPayload) as ArchitectureEvent;

    if (topic === MQTT_TOPICS.ALERTS_CRITICAL) {
      this.events.insert("alerts", topic, event);
      return;
    }

    if (topic === MQTT_TOPICS.BASE_SYNC_STATUS) {
      this.events.insert("sync_batches", topic, event);
      return;
    }

    this.events.insert("telemetry_events", topic, event);

    if (event.type === "MISSION_COMPLETED" && typeof event.payload.missionId === "string") {
      this.missions.updateStatus(event.payload.missionId, "completed", event.timestamp);
    }
  }
}
