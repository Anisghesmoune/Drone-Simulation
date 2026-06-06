import type { DashboardSnapshot } from "@daas/shared";
import type { EventRepository } from "../repositories/eventRepository.js";
import type { MissionRepository } from "../repositories/missionRepository.js";

export class DashboardService {
  constructor(
    private readonly missions: MissionRepository,
    private readonly events: EventRepository
  ) {}

  snapshot(): DashboardSnapshot {
    return {
      missions: this.missions.latest(),
      telemetryCount: this.events.count("telemetry_events"),
      alertCount: this.events.count("alerts"),
      latestTelemetry: this.events.latest("telemetry_events", 20),
      latestAlerts: this.events.latest("alerts", 20),
      syncBatches: this.events.latest("sync_batches", 10)
    };
  }
}
