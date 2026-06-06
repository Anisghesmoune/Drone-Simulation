import EasyStar from "easystarjs";
import type { CoverageCell, GridPoint } from "@daas/shared";
import { key } from "./simulation";

const WALKABLE = 0;
const BLOCKED = 1;

export class PathPlanner {
  constructor(
    private readonly grid: CoverageCell[],
    private readonly columns: number,
    private readonly rows: number
  ) {}

  findPath(start: GridPoint, target: GridPoint): GridPoint[] | undefined {
    if (!this.inBounds(start) || !this.inBounds(target) || this.isBlocked(target)) return undefined;
    if (start.x === target.x && start.y === target.y) return [];

    const engine = new EasyStar.js();
    engine.setGrid(this.matrix());
    engine.setAcceptableTiles([WALKABLE]);
    engine.enableSync();

    let result: GridPoint[] | undefined;
    engine.findPath(start.x, start.y, target.x, target.y, (path) => {
      result = path ? path.slice(1).map((point) => ({ x: point.x, y: point.y })) : undefined;
    });
    engine.calculate();
    return result;
  }

  findReachableTarget(start: GridPoint, candidates: GridPoint[]): { target: GridPoint; path: GridPoint[] } | undefined {
    for (const candidate of candidates) {
      const path = this.findPath(start, candidate);
      if (path) return { target: candidate, path };
    }
    return undefined;
  }

  isBlocked(point: GridPoint): boolean {
    return this.gridByKey().get(key(point))?.status === "obstacle";
  }

  private matrix(): number[][] {
    const blocked = this.gridByKey();
    return Array.from({ length: this.rows }, (_, y) =>
      Array.from({ length: this.columns }, (_, x) => {
        return blocked.get(`${x}:${y}`)?.status === "obstacle" ? BLOCKED : WALKABLE;
      })
    );
  }

  private gridByKey(): Map<string, CoverageCell> {
    return new Map(this.grid.map((cell) => [key(cell), cell]));
  }

  private inBounds(point: GridPoint): boolean {
    return point.x >= 0 && point.x < this.columns && point.y >= 0 && point.y < this.rows;
  }
}
