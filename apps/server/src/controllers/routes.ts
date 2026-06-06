import express from "express";
import type { EventRepository } from "../repositories/eventRepository.js";
import type { MissionRepository } from "../repositories/missionRepository.js";
import type { DashboardService } from "../services/dashboardService.js";
import type { MissionService } from "../services/missionService.js";

export function createRoutes(
  missions: MissionService,
  missionRepository: MissionRepository,
  events: EventRepository,
  dashboard: DashboardService
) {
  const router = express.Router();

  router.get("/health", (_req, res) => {
    res.json({ ok: true, service: "daas-cloud-backend", timestamp: Date.now() });
  });

  router.post("/missions", async (_req, res, next) => {
    try {
      const mission = await missions.createMission();
      res.status(201).json(mission);
    } catch (error) {
      next(error);
    }
  });

  router.get("/missions", (req, res) => {
    res.json(missionRepository.all(readLimit(req.query.limit, 50)));
  });

  router.get("/telemetry", (req, res) => {
    res.json(events.latest("telemetry_events", readLimit(req.query.limit, 25)));
  });

  router.get("/alerts", (req, res) => {
    res.json(events.latest("alerts", readLimit(req.query.limit, 25)));
  });

  router.get("/sync-batches", (req, res) => {
    res.json(events.latest("sync_batches", readLimit(req.query.limit, 25)));
  });

  router.get("/dashboard", (_req, res) => {
    res.json(dashboard.snapshot());
  });

  router.post("/demo/reset", (_req, res) => {
    events.clear();
    missionRepository.clear();
    res.status(204).send();
  });

  return router;
}

function readLimit(value: unknown, fallback: number): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw ?? fallback);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(100, Math.floor(parsed)));
}
