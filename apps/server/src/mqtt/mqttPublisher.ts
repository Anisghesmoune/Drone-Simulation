import mqtt, { type MqttClient } from "mqtt";
import type { ArchitectureEvent, MqttTopic } from "@daas/shared";

export class MqttPublisher {
  private client?: MqttClient;

  connect(url: string): Promise<void> {
    this.client = mqtt.connect(url, { clientId: `cloud-publisher-${Date.now()}` });
    return new Promise((resolve, reject) => {
      this.client?.once("connect", () => resolve());
      this.client?.once("error", reject);
    });
  }

  publish(topic: MqttTopic, event: ArchitectureEvent, qos: 0 | 1 | 2 = 1): Promise<void> {
    if (!this.client?.connected) {
      return Promise.reject(new Error("MQTT publisher is not connected"));
    }

    return new Promise((resolve, reject) => {
      this.client?.publish(topic, JSON.stringify(event), { qos }, (error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }
}
