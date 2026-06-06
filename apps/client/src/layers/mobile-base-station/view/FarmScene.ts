import Phaser from "phaser";
import { FIELD_COLUMNS, FIELD_ROWS, type CellStatus, type DroneState } from "@daas/shared";
import { demoAssets } from "../../../shared/demo/assets";
import { isBaseFootprint, useSwarmStore } from "../viewmodel/swarmViewModel";

const CELL = 22;
const LEFT = 28;
const TOP = 28;

const TEXTURE = {
  empty: "field-empty",
  assigned: "field-planted",
  covered: "field-sprayed",
  drone: "drone",
  base: "mobile-base",
  spray: "spray-effect"
} as const;

type FarmSceneCallbacks = {
  onLoadProgress?: (progress: number) => void;
  onReady?: () => void;
};

export class FarmScene extends Phaser.Scene {
  private graphics?: Phaser.GameObjects.Graphics;
  private baseSprite?: Phaser.GameObjects.Image;
  private labels = new Map<string, Phaser.GameObjects.Text>();
  private cellSprites = new Map<string, Phaser.GameObjects.Image>();
  private droneSprites = new Map<string, Phaser.GameObjects.Image>();
  private spraySprites = new Map<string, Phaser.GameObjects.Image>();
  private readonly callbacks?: FarmSceneCallbacks;

  constructor(callbacks?: FarmSceneCallbacks) {
    super("FarmScene");
    this.callbacks = callbacks;
  }

  preload(): void {
    this.callbacks?.onLoadProgress?.(0);
    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => {
      this.callbacks?.onLoadProgress?.(progress);
    });
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      this.callbacks?.onLoadProgress?.(1);
      this.callbacks?.onReady?.();
    });

    this.load.svg(TEXTURE.empty, demoAssets.fieldTilesEmpty);
    this.load.svg(TEXTURE.assigned, demoAssets.fieldTiles);
    this.load.svg(TEXTURE.covered, demoAssets.fieldTilesSprayed);
    this.load.svg(TEXTURE.drone, demoAssets.drone);
    this.load.image(TEXTURE.base, demoAssets.base);
    this.load.svg(TEXTURE.spray, demoAssets.sprayEffect);
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#eef2d7");
    this.graphics = this.add.graphics();
    this.baseSprite = this.add
      .image(LEFT + CELL * 2.6, TOP + CELL * 1.9, TEXTURE.base)
      .setDisplaySize(CELL * 3.4, CELL * 2.7)
      .setDepth(9);

    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      const state = useSwarmStore.getState();
      if (!state.obstaclePlacementEnabled) return;
      const point = pointFromScene(pointer.x, pointer.y);
      if (point) state.placeObstacleAt(point);
    });
  }

  update(time: number): void {
    const state = useSwarmStore.getState();
    const graphics = this.graphics;
    if (!graphics) return;

    graphics.clear();
    drawFarmBackdrop(graphics);
    this.syncCells();

    graphics.lineStyle(1, 0x556b2f, 0.18);
    for (let x = 0; x <= FIELD_COLUMNS; x += 1) {
      graphics.lineBetween(LEFT + x * CELL, TOP, LEFT + x * CELL, TOP + FIELD_ROWS * CELL);
    }
    for (let y = 0; y <= FIELD_ROWS; y += 1) {
      graphics.lineBetween(LEFT, TOP + y * CELL, LEFT + FIELD_COLUMNS * CELL, TOP + y * CELL);
    }

    state.grid.forEach((cell) => {
      if (cell.status !== "obstacle" || isBaseFootprint(cell)) return;
      const center = cellCenter(cell.x, cell.y);
      graphics.fillStyle(0xb91c1c, 0.95);
      graphics.fillCircle(center.x, center.y, CELL * 0.28);
      graphics.lineStyle(2, 0xffffff, 0.85);
      graphics.strokeCircle(center.x, center.y, CELL * 0.32);
    });

    this.drawBaseState(time);
    this.syncDrones(state.drones);

    if (state.obstaclePlacementEnabled) {
      graphics.lineStyle(4, 0xd97706, 0.85);
      graphics.strokeRoundedRect(LEFT - 4, TOP - 4, FIELD_COLUMNS * CELL + 8, FIELD_ROWS * CELL + 8, 10);
    }
  }

  private syncCells(): void {
    const state = useSwarmStore.getState();
    const seen = new Set<string>();

    state.grid.forEach((cell) => {
      const id = `${cell.x}:${cell.y}`;
      seen.add(id);
      const texture = textureForCell(cell.status);
      const center = cellCenter(cell.x, cell.y);
      let sprite = this.cellSprites.get(id);

      if (!sprite) {
        sprite = this.add.image(center.x, center.y, texture).setDisplaySize(CELL, CELL).setDepth(1);
        this.cellSprites.set(id, sprite);
      }

      if (sprite.texture.key !== texture) sprite.setTexture(texture);
      sprite.setPosition(center.x, center.y);
      sprite.setVisible(!isBaseFootprint({ x: cell.x, y: cell.y }));
      sprite.setAlpha(cell.status === "obstacle" ? 0.35 : cell.status === "assigned" ? 0.92 : 1);
    });

    this.cellSprites.forEach((sprite, id) => {
      if (seen.has(id)) return;
      sprite.destroy();
      this.cellSprites.delete(id);
    });
  }

  private syncDrones(drones: DroneState[]): void {
    const graphics = this.graphics;
    if (!graphics) return;

    const seen = new Set<string>();
    drones.forEach((drone) => {
      seen.add(drone.id);
      const center = cellCenter(drone.x, drone.y);
      let sprite = this.droneSprites.get(drone.id);
      let spray = this.spraySprites.get(drone.id);

      if (!sprite) {
        sprite = this.add.image(center.x, center.y, TEXTURE.drone).setDisplaySize(CELL * 1.8, CELL * 1.12).setDepth(12);
        this.droneSprites.set(drone.id, sprite);
      }

      if (!spray) {
        spray = this.add.image(center.x, center.y + 8, TEXTURE.spray).setDisplaySize(CELL * 1.65, CELL * 1.65).setDepth(11);
        this.spraySprites.set(drone.id, spray);
      }

      sprite.setPosition(center.x, center.y);
      sprite.setAlpha(drone.status === "failed" ? 0.32 : 1);
      sprite.setTint(tintForDrone(drone));
      spray.setPosition(center.x, center.y + 8);
      spray.setVisible(drone.status === "spraying");
      spray.setAlpha(0.18);

      if (drone.path?.length) {
        graphics.lineStyle(2, 0x0f766e, 0.35);
        let previous = center;
        drone.path.slice(0, 6).forEach((point) => {
          const next = cellCenter(point.x, point.y);
          graphics.lineBetween(previous.x, previous.y, next.x, next.y);
          previous = next;
        });
      }

      if (drone.isLeader) {
        graphics.fillStyle(0xf59e0b, 1);
        graphics.fillTriangle(center.x, center.y - 28, center.x - 8, center.y - 16, center.x + 8, center.y - 16);
      }

      this.drawText(drone.id, center.x - 10, center.y + 15, drone.status === "failed" ? "#57534e" : "#1c1917");
    });

    this.droneSprites.forEach((sprite, id) => {
      if (seen.has(id)) return;
      sprite.destroy();
      this.droneSprites.delete(id);
    });
    this.spraySprites.forEach((sprite, id) => {
      if (seen.has(id)) return;
      sprite.destroy();
      this.spraySprites.delete(id);
    });
  }

  private drawBaseState(time: number): void {
    const state = useSwarmStore.getState();
    const graphics = this.graphics;
    if (!graphics || !this.baseSprite) return;

    const center = { x: LEFT + CELL * 2.6, y: TOP + CELL * 1.9 };
    const pulse = 0.5 + Math.sin(time / 220) * 0.18;
    graphics.fillStyle(0x24352d, 0.88);
    graphics.fillRoundedRect(LEFT + CELL * 0.4, TOP + CELL * 0.35, CELL * 4.4, CELL * 3.05, 10);
    graphics.lineStyle(2, 0x7f8f83, 0.42);
    graphics.strokeRoundedRect(LEFT + CELL * 0.4, TOP + CELL * 0.35, CELL * 4.4, CELL * 3.05, 10);
    graphics.fillStyle(state.mqttConnected ? 0x16a34a : 0x94a3b8, state.syncStatus === "syncing" ? pulse : 0.18);
    graphics.fillCircle(center.x, center.y, CELL * 1.8);
    graphics.lineStyle(3, state.mqttConnected ? 0x16a34a : 0x64748b, 0.65);
    graphics.strokeCircle(center.x, center.y, CELL * 1.38);
    this.baseSprite.setAlpha(state.mqttConnected ? 1 : 0.58);
    this.drawText("BASE", center.x - 17, center.y + 34, "#1f2937");
  }

  private drawText(id: string, x: number, y: number, color: string): void {
    const existing = this.labels.get(id);
    if (existing) {
      existing.setPosition(x, y);
      existing.setColor(color);
      return;
    }
    const label = this.add
      .text(x, y, id, {
        fontSize: "11px",
        fontFamily: "Inter, sans-serif",
        color,
        fontStyle: "700",
        stroke: "#fffdf5",
        strokeThickness: 3
      })
      .setDepth(20);
    this.labels.set(id, label);
  }
}

export const farmSceneSize = {
  width: LEFT * 2 + FIELD_COLUMNS * CELL,
  height: TOP * 2 + FIELD_ROWS * CELL
};

function drawFarmBackdrop(graphics: Phaser.GameObjects.Graphics): void {
  graphics.fillStyle(0xd9d6a8, 1);
  graphics.fillRoundedRect(LEFT - 18, TOP - 18, FIELD_COLUMNS * CELL + 36, FIELD_ROWS * CELL + 36, 16);
  graphics.fillStyle(0xf6f0d8, 1);
  graphics.fillRoundedRect(LEFT - 10, TOP - 10, FIELD_COLUMNS * CELL + 20, FIELD_ROWS * CELL + 20, 12);
  graphics.fillStyle(0x2d3a32, 0.92);
  graphics.fillRoundedRect(LEFT - 2, TOP - 2, CELL * 5 + 4, CELL * 3 + 4, 10);
  graphics.lineStyle(5, 0xb7a568, 0.45);
  graphics.lineBetween(LEFT - 14, TOP + CELL * 5.5, LEFT + FIELD_COLUMNS * CELL + 14, TOP + CELL * 4.2);
  graphics.lineBetween(LEFT + CELL * 7, TOP - 14, LEFT + CELL * 11, TOP + FIELD_ROWS * CELL + 14);
}

function pointFromScene(x: number, y: number): { x: number; y: number } | undefined {
  const gridX = Math.floor((x - LEFT) / CELL);
  const gridY = Math.floor((y - TOP) / CELL);
  if (gridX < 0 || gridX >= FIELD_COLUMNS || gridY < 0 || gridY >= FIELD_ROWS) return undefined;
  return { x: gridX, y: gridY };
}

function cellCenter(x: number, y: number): { x: number; y: number } {
  return {
    x: LEFT + x * CELL + CELL / 2,
    y: TOP + y * CELL + CELL / 2
  };
}

function textureForCell(status: CellStatus): string {
  if (status === "covered") return TEXTURE.covered;
  if (status === "assigned") return TEXTURE.assigned;
  return TEXTURE.empty;
}

function tintForDrone(drone: DroneState): number {
  if (drone.status === "failed") return 0x78716c;
  if (drone.isLeader) return 0xfacc15;
  if (drone.status === "returning") return 0x60a5fa;
  return 0xffffff;
}
