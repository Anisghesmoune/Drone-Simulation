import { describe, expect, it } from "vitest";
import type { CoverageCell } from "@daas/shared";
import { HEARTBEAT_TIMEOUT_MS } from "@daas/shared";
import { EventBusMesh } from "../layers/drone-swarm/domain/EventBusMesh";
import { tickDroneAgent } from "../layers/drone-swarm/domain/DroneAgent";
import { detectTimedOutFailures } from "../layers/drone-swarm/domain/FailureDetector";
import { PathPlanner } from "../layers/drone-swarm/domain/PathPlanner";
import {
  createDrones,
  createGrid,
  createSectors,
  electLeader,
  preserveObstacleLayout,
  redistributeCells,
} from "../layers/drone-swarm/domain/simulation";

describe("simulation domain", () => {
  it("creates four sectors", () => {
    expect(createSectors()).toHaveLength(4);
  });

  it("reserves the base footprint as blocked terrain", () => {
    const grid = createGrid();
    expect(
      grid
        .filter((cell) => cell.x <= 4 && cell.y <= 2)
        .every((cell) => cell.status === "obstacle"),
    ).toBe(true);
  });

  it("preserves manually placed obstacles when a mission starts", () => {
    const initial = createGrid(6, 6).map((cell) =>
      cell.x === 5 && cell.y === 5 ? { ...cell, status: "obstacle" as const } : cell,
    );
    const next = preserveObstacleLayout(createGrid(6, 6), initial);
    expect(next.find((cell) => cell.x === 5 && cell.y === 5)?.status).toBe("obstacle");
  });

  it("elects highest battery active drone", () => {
    const drones = createDrones().map((drone) =>
      drone.id === "D1" ? { ...drone, status: "failed" as const } : drone
    );
    expect(electLeader(drones)?.id).toBe("D2");
  });

  it("redistributes failed drone cells only to active drones", () => {
    const drones = createDrones().map((drone) =>
      drone.id === "D2" ? { ...drone, status: "failed" as const } : drone
    );
    const grid = createGrid(4, 4).map((cell) => ({
      ...cell,
      assignedDroneId: cell.x > 1 ? "D2" : "D1",
      status: "assigned" as const
    }));
    const result = redistributeCells("D2", drones, grid);
    expect(result.D2).toBeUndefined();
    expect(Object.values(result).flat().length).toBe(8);
  });

  it("does not redistribute cells to returning drones", () => {
    const drones = createDrones().map((drone) =>
      drone.id === "D1"
        ? { ...drone, status: "returning" as const }
        : drone.id === "D2"
          ? { ...drone, status: "failed" as const }
          : drone
    );
    const grid = createGrid(4, 4).map((cell) => ({
      ...cell,
      assignedDroneId: cell.x > 1 ? "D2" : "D3",
      status: "assigned" as const
    }));
    const result = redistributeCells("D2", drones, grid);
    expect(result.D1).toBeUndefined();
    expect(result.D2).toBeUndefined();
    expect(Object.values(result).flat().length).toBe(8);
  });

  it("does not redistribute unfinished cells to drones without safe reserve", () => {
    const drones = createDrones().map((drone) =>
      drone.id === "D2"
        ? { ...drone, status: "failed" as const }
        : drone.id === "D3"
          ? { ...drone, battery: 10 }
          : drone
    );
    const grid = createGrid(8, 8).map((cell) => ({
      ...cell,
      status: cell.x > 4 ? "assigned" as const : "empty" as const,
      assignedDroneId: cell.x > 4 ? "D2" : undefined,
    }));
    const result = redistributeCells("D2", drones, grid);
    expect(result.D3).toEqual([]);
  });

  it("plans around obstacle cells", () => {
    const grid = createGrid(5, 5).map((cell): CoverageCell => {
      if (cell.x === 2 && cell.y < 4) return { ...cell, status: "obstacle" };
      return { ...cell, status: "empty" };
    });
    const planner = new PathPlanner(grid, 5, 5);
    const path = planner.findPath({ x: 0, y: 0 }, { x: 4, y: 0 });
    expect(path).toBeDefined();
    expect(path?.some((point) => point.x === 2 && point.y < 4)).toBe(false);
  });

  it("skips unreachable obstacle-blocked cells", () => {
    const grid = createGrid(3, 3).map((cell): CoverageCell => {
      const blocked = (cell.x === 1 && cell.y === 0) || (cell.x === 0 && cell.y === 1);
      return blocked ? { ...cell, status: "obstacle" } : { ...cell, status: "empty" };
    });
    const planner = new PathPlanner(grid, 3, 3);
    expect(planner.findPath({ x: 0, y: 0 }, { x: 2, y: 2 })).toBeUndefined();
  });

  it("sprays transit cells as the drone moves through them", () => {
    const grid = createGrid(4, 4).map((cell): CoverageCell => ({
      ...cell,
      status: "assigned",
      assignedDroneId: "D1",
    }));
    const drone = {
      ...createDrones()[0],
      x: 0,
      y: 0,
      status: "moving" as const,
      targetCell: { x: 2, y: 0 },
      path: [{ x: 1, y: 0 }, { x: 2, y: 0 }],
    };

    const result = tickDroneAgent(drone, grid, new PathPlanner(grid, 4, 4));

    expect(result.drone.status).toBe("spraying");
    expect(result.grid.find((cell) => cell.x === 1 && cell.y === 0)?.status).toBe("covered");
    expect(result.events.some((event) => event.type === "SPRAY_DATA")).toBe(true);
  });

  it("keeps a retained target even if the shared progress map already covered it", () => {
    const grid = createGrid(5, 5).map((cell): CoverageCell => {
      if (cell.x === 2 && cell.y === 0) {
        return { ...cell, status: "covered", assignedDroneId: "D1" };
      }
      if ((cell.x === 3 || cell.x === 4) && cell.y === 0) {
        return { ...cell, status: "assigned", assignedDroneId: "D1" };
      }
      return { ...cell, status: "empty" };
    });
    const drone = {
      ...createDrones()[0],
      x: 0,
      y: 0,
      status: "moving" as const,
      targetCell: { x: 2, y: 0 },
      path: [{ x: 1, y: 0 }, { x: 2, y: 0 }],
    };

    const result = tickDroneAgent(drone, grid, new PathPlanner(grid, 5, 5));

    expect(result.drone.targetCell).toEqual({ x: 2, y: 0 });
    expect(result.grid.find((cell) => cell.x === 1 && cell.y === 0)?.status).toBe("covered");
  });

  it("detects pending heartbeat timeouts", () => {
    const now = Date.now();
    const drones = createDrones().map((drone) =>
      drone.id === "D2"
        ? { ...drone, status: "failed" as const, lastHeartbeatAt: now - HEARTBEAT_TIMEOUT_MS - 1 }
        : drone
    );
    expect(detectTimedOutFailures(drones, new Set(["D2"]), now, HEARTBEAT_TIMEOUT_MS)).toEqual(["D2"]);
  });

  it("publishes routed events through the mesh observer", () => {
    const mesh = new EventBusMesh<{ type: string; id: string }>((event) => event.type);
    const seen: string[] = [];
    mesh.subscribe("HEARTBEAT_SIGNAL", (event) => seen.push(event.id));
    mesh.subscribe("*", (event) => seen.push(`all:${event.id}`));

    mesh.publish({ type: "HEARTBEAT_SIGNAL", id: "event-1" });

    expect(seen).toEqual(["event-1", "all:event-1"]);
  });
});
