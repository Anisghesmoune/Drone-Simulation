import Dexie, { type Table } from "dexie";
import type { ArchitectureEvent, MqttTopic } from "@daas/shared";

export type QueuedMessage = {
  id?: number;
  topic: MqttTopic;
  event: ArchitectureEvent;
  createdAt: number;
};

class BaseStationQueue extends Dexie {
  queued!: Table<QueuedMessage, number>;

  constructor() {
    super("daas-base-station-cache");
    this.version(1).stores({
      queued: "++id, createdAt, topic"
    });
  }
}

const db = new BaseStationQueue();

export async function enqueueMessage(topic: MqttTopic, event: ArchitectureEvent): Promise<number> {
  return db.queued.add({ topic, event, createdAt: Date.now() });
}

export async function queuedCount(): Promise<number> {
  return db.queued.count();
}

export async function getQueuedMessages(limit: number): Promise<QueuedMessage[]> {
  return db.queued.orderBy("createdAt").limit(limit).toArray();
}

export async function removeQueuedMessages(ids: number[]): Promise<void> {
  await db.queued.bulkDelete(ids);
}

export async function clearQueue(): Promise<void> {
  await db.queued.clear();
}
