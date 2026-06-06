import express from "express";
import cors from "cors";
import { createRoutes } from "./controllers/routes.js";
import type { EventRepository } from "./repositories/eventRepository.js";
import type { MissionRepository } from "./repositories/missionRepository.js";
import type { DashboardService } from "./services/dashboardService.js";
import type { MissionService } from "./services/missionService.js";

export function createApp(
  missions: MissionService,
  missionRepository: MissionRepository,
  events: EventRepository,
  dashboard: DashboardService
) {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use("/api", createRoutes(missions, missionRepository, events, dashboard));
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = error instanceof Error ? error.message : "Unknown server error";
    res.status(500).json({ error: message });
  });
  return app;
}
