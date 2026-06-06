import { describe, expect, it } from "vitest";
import { MQTT_TOPICS, createEvent } from "./index";

describe("shared contracts", () => {
  it("uses documented MQTT topic names", () => {
    expect(MQTT_TOPICS.SWARM_TELEMETRY).toBe("daas/swarm/telemetry");
    expect(MQTT_TOPICS.MISSION_COMMANDS).toBe("daas/mission/commands");
    expect(MQTT_TOPICS.ALERTS_CRITICAL).toBe("daas/alerts/critical");
  });

  it("creates architecture events with ids and timestamps", () => {
    const event = createEvent("MISSION_CREATED", "Cloud", { missionId: "M1" });
    expect(event.id).toContain("MISSION_CREATED");
    expect(event.timestamp).toBeGreaterThan(0);
    expect(event.payload.missionId).toBe("M1");
  });
});
