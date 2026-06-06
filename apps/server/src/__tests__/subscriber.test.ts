import { describe, expect, it } from "vitest";
import { MQTT_TOPICS, createEvent } from "@daas/shared";
import { openDatabase } from "../db/database.js";
import { EventRepository } from "../repositories/eventRepository.js";
import { MissionRepository } from "../repositories/missionRepository.js";
import { MqttSubscriber } from "../mqtt/mqttSubscriber.js";

describe("MQTT subscriber routing", () => {
  it("stores telemetry and deduplicates critical alerts", async () => {
    const database = await openDatabase(":memory:");
    const events = new EventRepository(database);
    const missions = new MissionRepository(database);
    const subscriber = new MqttSubscriber(events, missions);
    const telemetry = createEvent("SPRAY_DATA", "MobileBase", { covered: 10 });
    const alert = createEvent("DRONE_FAILURE", "DroneSwarm", { droneId: "D2" }, "critical");

    subscriber.handleMessage(MQTT_TOPICS.SWARM_TELEMETRY, JSON.stringify(telemetry));
    subscriber.handleMessage(MQTT_TOPICS.ALERTS_CRITICAL, JSON.stringify(alert));
    subscriber.handleMessage(MQTT_TOPICS.ALERTS_CRITICAL, JSON.stringify(alert));

    expect(events.count("telemetry_events")).toBe(1);
    expect(events.count("alerts")).toBe(1);
  });

  it("stores sync batches and can clear persisted demo data", async () => {
    const database = await openDatabase(":memory:");
    const events = new EventRepository(database);
    const missions = new MissionRepository(database);
    const subscriber = new MqttSubscriber(events, missions);
    const sync = createEvent("SYNC_BATCH", "MobileBase", { count: 10 });

    subscriber.handleMessage(MQTT_TOPICS.BASE_SYNC_STATUS, JSON.stringify(sync));
    expect(events.count("sync_batches")).toBe(1);

    events.clear();
    missions.clear();
    expect(events.count("sync_batches")).toBe(0);
  });
});
