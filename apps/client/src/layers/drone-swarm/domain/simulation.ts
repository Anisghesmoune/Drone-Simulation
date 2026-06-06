import {
  DRONE_IDS,
  FIELD_COLUMNS,
  FIELD_ROWS,
  type CoverageCell,
  type DroneState,
  type GridPoint,
  type Sector
} from "@daas/shared";

export const BASE_RETURN_POINT: GridPoint = { x: 1, y: 3 };

export function createGrid(columns = FIELD_COLUMNS, rows = FIELD_ROWS): CoverageCell[] {
  const cells: CoverageCell[] = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      cells.push({ x, y, status: isBaseFootprint({ x, y }) ? "obstacle" : "empty" });
    }
  }
  return cells;
}

export function createDrones(): DroneState[] {
  return DRONE_IDS.map((id, index) => ({
    id,
    x: BASE_RETURN_POINT.x,
    y: BASE_RETURN_POINT.y + index * 5,
    battery: 100 - index * 4,
    status: "idle",
    lastHeartbeatAt: Date.now(),
    isLeader: false
  }));
}

export function createSectors(
  columns = FIELD_COLUMNS,
  rows = FIELD_ROWS,
  drones = createDrones()
): Sector[] {
  const halfColumns = Math.floor(columns / 2);
  const halfRows = Math.floor(rows / 2);
  const sectorBounds = [
    { id: "Sector-A", drone: "D1", x0: 0, x1: halfColumns - 1, y0: 0, y1: halfRows - 1 },
    { id: "Sector-B", drone: "D2", x0: halfColumns, x1: columns - 1, y0: 0, y1: halfRows - 1 },
    { id: "Sector-C", drone: "D3", x0: 0, x1: halfColumns - 1, y0: halfRows, y1: rows - 1 },
    { id: "Sector-D", drone: "D4", x0: halfColumns, x1: columns - 1, y0: halfRows, y1: rows - 1 }
  ];

  const sectors = sectorBounds.map((bounds) => {
    const cells: GridPoint[] = [];
    for (let y = bounds.y0; y <= bounds.y1; y += 1) {
      const xs = range(bounds.x0, bounds.x1);
      const rowXs = (y - bounds.y0) % 2 === 0 ? xs : xs.reverse();
      rowXs.forEach((x) => {
        const point = { x, y };
        if (!isBaseFootprint(point)) cells.push(point);
      });
    }
    return {
      id: bounds.id,
      fallbackDroneId: bounds.drone,
      center: cells[Math.floor(cells.length / 2)] ?? { x: bounds.x0, y: bounds.y0 },
      cells,
    };
  });

  const remainingDrones = drones.filter((drone) => drone.status !== "failed");
  const assignments = new Map<string, string>();

  [...sectors]
    .sort((left, right) => distance(BASE_RETURN_POINT, right.center) - distance(BASE_RETURN_POINT, left.center))
    .forEach((sector) => {
      const candidatePool = remainingDrones.length ? remainingDrones : drones;
      const best = candidatePool
        .filter((drone) => hasSafeCoverageReserve(drone, sector.center, 0))
        .sort((left, right) => coverageScore(right, sector.center, 0) - coverageScore(left, sector.center, 0))[0]
        ?? candidatePool.sort((left, right) => coverageScore(right, sector.center, 0) - coverageScore(left, sector.center, 0))[0];

      if (best) {
        assignments.set(sector.id, best.id);
        const index = remainingDrones.findIndex((drone) => drone.id === best.id);
        if (index >= 0) remainingDrones.splice(index, 1);
      }
    });

  return sectors.map((sector) => ({
    id: sector.id,
    assignedDroneId: assignments.get(sector.id) ?? sector.fallbackDroneId,
    cells: sector.cells,
  }));
}

export function assignSectorsToGrid(grid: CoverageCell[], sectors: Sector[]): CoverageCell[] {
  const assignment = new Map<string, Sector>();
  sectors.forEach((sector) => sector.cells.forEach((cell) => assignment.set(key(cell), sector)));

  return grid.map((cell) => {
    const sector = assignment.get(key(cell));
    if (!sector) return cell;
    if (cell.status === "obstacle") {
      return { ...cell, sectorId: undefined, assignedDroneId: undefined };
    }
    return {
      ...cell,
      status: "assigned",
      sectorId: sector.id,
      assignedDroneId: sector.assignedDroneId
    };
  });
}

export function preserveObstacleLayout(grid: CoverageCell[], existingGrid: CoverageCell[]): CoverageCell[] {
  const preservedObstacles = new Set(
    existingGrid
      .filter((cell) => cell.status === "obstacle" && !isBaseFootprint(cell))
      .map((cell) => key(cell))
  );

  return grid.map((cell) =>
    preservedObstacles.has(key(cell)) ? { ...cell, status: "obstacle" } : cell
  );
}

export function calculateProgress(grid: CoverageCell[]): number {
  const coverable = grid.filter((cell) => cell.status !== "obstacle");
  if (coverable.length === 0) return 0;
  const covered = coverable.filter((cell) => cell.status === "covered").length;
  return Math.round((covered / coverable.length) * 100);
}

export function summarizeCoverage(grid: CoverageCell[], drones: DroneState[]): {
  completed: number;
  active: number;
  uncovered: number;
} {
  const coverable = grid.filter((cell) => cell.status !== "obstacle");
  const completed = coverable.filter((cell) => cell.status === "covered").length;
  const active = drones.filter(
    (drone) => drone.status === "moving" || drone.status === "spraying"
  ).length;
  return {
    completed,
    active,
    uncovered: Math.max(0, coverable.length - completed),
  };
}

export function electLeader(drones: DroneState[]): DroneState | undefined {
  return drones
    .filter((drone) => drone.status !== "failed" && drone.status !== "returning")
    .sort((a, b) => b.battery - a.battery)[0];
}

export function redistributeCells(
  failedDroneId: string,
  drones: DroneState[],
  grid: CoverageCell[]
): Record<string, GridPoint[]> {
  const active = drones.filter(
    (drone) => drone.id !== failedDroneId && drone.status !== "failed" && drone.status !== "returning"
  );
  const remaining = grid.filter(
    (cell) =>
      cell.assignedDroneId === failedDroneId &&
      cell.status !== "covered" &&
      cell.status !== "obstacle"
  );

  const assignments: Record<string, GridPoint[]> = Object.fromEntries(active.map((drone) => [drone.id, []]));
  const workload: Record<string, number> = Object.fromEntries(
    active.map((drone) => [
      drone.id,
      grid.filter(
        (cell) =>
          cell.assignedDroneId === drone.id &&
          cell.status !== "covered" &&
          cell.status !== "obstacle"
      ).length,
    ])
  );

  remaining.forEach((cell) => {
    const eligible = active.filter((drone) => hasSafeCoverageReserve(drone, cell, workload[drone.id] ?? 0));
    const candidatePool = eligible.length ? eligible : active;
    const best = candidatePool
      .map((drone) => ({
        drone,
        score: coverageScore(drone, cell, workload[drone.id] ?? 0),
      }))
      .sort((left, right) => right.score - left.score)[0]?.drone;

    if (best) {
      assignments[best.id].push({ x: cell.x, y: cell.y });
      workload[best.id] = (workload[best.id] ?? 0) + 1;
    }
  });

  return assignments;
}

export function nextTargetForDrone(droneId: string, grid: CoverageCell[]): GridPoint | undefined {
  return grid.find(
    (cell) =>
      cell.assignedDroneId === droneId &&
      cell.status !== "covered" &&
      cell.status !== "obstacle"
  );
}

export function moveToward(current: GridPoint, target: GridPoint): GridPoint {
  const dx = target.x - current.x;
  const dy = target.y - current.y;
  if (Math.abs(dx) > Math.abs(dy)) {
    return { x: current.x + Math.sign(dx), y: current.y };
  }
  if (dy !== 0) {
    return { x: current.x, y: current.y + Math.sign(dy) };
  }
  return current;
}

export function key(point: GridPoint): string {
  return `${point.x}:${point.y}`;
}

export function isBaseFootprint(point: GridPoint): boolean {
  return point.x >= 0 && point.x <= 4 && point.y >= 0 && point.y <= 2;
}

function distance(a: GridPoint, b: GridPoint): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function coverageScore(drone: DroneState, point: GridPoint, workload: number): number {
  const distancePenalty = distance(drone, point) * 0.9;
  const returnReservePenalty = distance(BASE_RETURN_POINT, point) * 0.08;
  const workloadPenalty = workload * 0.45;
  return drone.battery - distancePenalty - returnReservePenalty - workloadPenalty;
}

function hasSafeCoverageReserve(drone: DroneState, point: GridPoint, workload: number): boolean {
  const reserve = 14 + distance(BASE_RETURN_POINT, point) * 0.08 + workload * 0.08;
  return drone.battery > reserve;
}

function range(start: number, end: number): number[] {
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}
