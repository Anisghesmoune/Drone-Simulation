import http from "node:http";
import { describe, expect, it } from "vitest";
import { createEvent, type ArchitectureEvent, type MqttTopic } from "@daas/shared";
import { createApp } from "../app.js";
import { openDatabase } from "../db/database.js";
import { EventRepository } from "../repositories/eventRepository.js";
import { MissionRepository } from "../repositories/missionRepository.js";
import { DashboardService } from "../services/dashboardService.js";
import { MissionService } from "../services/missionService.js";

describe("backend REST routes", () => {
  it("exposes event collections and resets demo data", async () => {
    const database = await openDatabase(":memory:");
    const events = new EventRepository(database);
    const missions = new MissionRepository(database);
    const missionService = new MissionService(missions, {
      publish: async (_topic: MqttTopic, _event: ArchitectureEvent) => undefined
    } as never);
    const dashboard = new DashboardService(missions, events);
    const app = createApp(missionService, missions, events, dashboard);
    const server = http.createServer(app);

    events.insert("telemetry_events", "daas/swarm/telemetry", createEvent("SPRAY_DATA", "Drone", { covered: 1 }));
    events.insert("alerts", "daas/alerts/critical", createEvent("DRONE_FAILURE", "DroneSwarm", { droneId: "D2" }));

    await new Promise<void>((resolve) => server.listen(0, resolve));
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;
    const base = `http://127.0.0.1:${port}/api`;

    try {
      expect(await fetchJson<unknown[]>(`${base}/telemetry`)).toHaveLength(1);
      expect(await fetchJson<unknown[]>(`${base}/alerts`)).toHaveLength(1);

      const reset = await fetch(`${base}/demo/reset`, { method: "POST" });
      expect(reset.status).toBe(204);
      expect(await fetchJson<unknown[]>(`${base}/telemetry`)).toHaveLength(0);
      expect(await fetchJson<unknown[]>(`${base}/alerts`)).toHaveLength(0);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    }
  });
});

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json() as Promise<T>;
}
