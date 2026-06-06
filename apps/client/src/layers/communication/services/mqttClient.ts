import mqtt, { type MqttClient } from "mqtt";
import {
  MQTT_TOPICS,
  OFFLINE_SYNC_BATCH_DELAY_MS,
  OFFLINE_SYNC_BATCH_SIZE,
  createEvent,
  type ArchitectureEvent,
  type CircuitState,
  type MqttTopic
} from "@daas/shared";
import {
  enqueueMessage,
  getQueuedMessages,
  queuedCount,
  removeQueuedMessages
} from "./offlineQueue";

type MqttCallbacks = {
  onStatus: (connected: boolean) => void;
  onSessionStatus: (status: "disconnected" | "connecting" | "connected" | "reconnecting") => void;
  onCircuitState: (state: CircuitState) => void;
  onMessage: (topic: MqttTopic, event: ArchitectureEvent) => void;
  onCacheCount: (count: number) => void;
  onSyncBatch: () => void;
  onLocalEvent: (event: ArchitectureEvent) => void;
};

class BaseStationMqttClient {
  private client?: MqttClient;
  private callbacks?: MqttCallbacks;
  private manualOffline = false;
  private circuitState: CircuitState = "closed";

  connect(callbacks: MqttCallbacks): void {
    this.callbacks = callbacks;
    if (this.client && !this.manualOffline) {
      callbacks.onSessionStatus(this.client.connected ? "connected" : "connecting");
      callbacks.onStatus(this.client.connected);
      return;
    }

    this.manualOffline = false;
    callbacks.onSessionStatus("connecting");

    this.client = mqtt.connect("ws://localhost:4000/mqtt", {
      clientId: stableClientId(),
      reconnectPeriod: 1000,
      clean: false
    });

    this.client.on("connect", () => {
      callbacks.onStatus(true);
      callbacks.onSessionStatus("connected");
      this.setCircuitState("half-open");
      this.client?.subscribe(MQTT_TOPICS.MISSION_COMMANDS, { qos: 1 });
      callbacks.onLocalEvent(createEvent("NETWORK_ONLINE", "MobileBase", {}, "normal", "MQTT"));
      void this.flushQueue().then(() => this.setCircuitState("closed"));
    });

    this.client.on("reconnect", () => callbacks.onSessionStatus("reconnecting"));
    this.client.on("close", () => {
      callbacks.onStatus(false);
      callbacks.onSessionStatus(this.manualOffline ? "disconnected" : "reconnecting");
      this.setCircuitState("open");
    });
    this.client.on("offline", () => {
      callbacks.onStatus(false);
      callbacks.onSessionStatus(this.manualOffline ? "disconnected" : "reconnecting");
      this.setCircuitState("open");
    });
    this.client.on("message", (topic, payload) => {
      callbacks.onMessage(topic as MqttTopic, JSON.parse(payload.toString()) as ArchitectureEvent);
    });
  }

  disconnect(): void {
    this.manualOffline = true;
    this.client?.end(true);
    this.client = undefined;
    this.callbacks?.onStatus(false);
    this.callbacks?.onSessionStatus("disconnected");
    this.setCircuitState("open");
    this.callbacks?.onLocalEvent(createEvent("NETWORK_OFFLINE", "MobileBase", {}, "critical", "MQTT"));
  }

  reconnect(): void {
    if (!this.callbacks) return;
    this.manualOffline = false;
    this.connect(this.callbacks);
  }

  async publish(topic: MqttTopic, event: ArchitectureEvent, qos: 0 | 1 | 2 = 1): Promise<void> {
    if (this.manualOffline || !this.client?.connected) {
      this.setCircuitState("open");
      await this.cacheMessage(topic, event);
      return;
    }

    try {
      await new Promise<void>((resolve, reject) => {
        this.client?.publish(topic, JSON.stringify(event), { qos }, (error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    } catch {
      this.setCircuitState("open");
      await this.cacheMessage(topic, event);
      return;
    }

    this.setCircuitState("closed");
    this.callbacks?.onLocalEvent(createEvent("MQTT_PUBLISH", "MQTT", { topic, eventId: event.id }, "normal"));
  }

  async flushQueue(): Promise<void> {
    if (!this.client?.connected || this.manualOffline) return;
    let batch = await getQueuedMessages(OFFLINE_SYNC_BATCH_SIZE);

    while (batch.length > 0 && this.client?.connected && !this.manualOffline) {
      const ids: number[] = [];
      for (const message of batch) {
        await this.publish(message.topic, message.event, 1);
        if (message.id) ids.push(message.id);
      }
      await removeQueuedMessages(ids);
      const syncEvent = createEvent("SYNC_BATCH", "MobileBase", { count: ids.length }, "normal", "Cloud");
      await this.publish(MQTT_TOPICS.BASE_SYNC_STATUS, syncEvent, 1);
      this.callbacks?.onSyncBatch();
      this.callbacks?.onLocalEvent(createEvent("CLOUD_SYNC", "MobileBase", { count: ids.length }, "normal"));
      this.callbacks?.onCacheCount(await queuedCount());
      await delay(OFFLINE_SYNC_BATCH_DELAY_MS);
      batch = await getQueuedMessages(OFFLINE_SYNC_BATCH_SIZE);
    }
  }

  private async cacheMessage(topic: MqttTopic, event: ArchitectureEvent): Promise<void> {
    await enqueueMessage(topic, event);
    this.callbacks?.onLocalEvent(createEvent("LOCAL_CACHE_WRITE", "MobileBase", { topic, eventId: event.id }, "normal"));
    this.callbacks?.onCacheCount(await queuedCount());
  }

  private setCircuitState(state: CircuitState): void {
    if (this.circuitState === state) return;
    this.circuitState = state;
    this.callbacks?.onCircuitState(state);
  }
}

function stableClientId(): string {
  const key = "daas-mobile-base-client-id";
  const existing = window.localStorage.getItem(key);
  if (existing) return existing;
  const created = `mobile-base-${crypto.randomUUID()}`;
  window.localStorage.setItem(key, created);
  return created;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export const baseStationMqtt = new BaseStationMqttClient();
