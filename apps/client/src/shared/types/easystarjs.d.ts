declare module "easystarjs" {
  type PathPoint = { x: number; y: number };

  class EasyStar {
    setGrid(grid: number[][]): void;
    setAcceptableTiles(tiles: number[]): void;
    enableSync(): void;
    findPath(
      startX: number,
      startY: number,
      endX: number,
      endY: number,
      callback: (path: PathPoint[] | null) => void
    ): void;
    calculate(): void;
  }

  const EasyStarNamespace: {
    js: typeof EasyStar;
  };

  export default EasyStarNamespace;
}
