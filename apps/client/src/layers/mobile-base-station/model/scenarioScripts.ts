import type { GridPoint } from "@daas/shared";

export type SwarmScenarioActions = {
  resetDemo: () => Promise<void>;
  startMissionFromCloud: () => Promise<void>;
  toggleNetwork: () => void;
  failDrone: (droneId: string) => void;
  addObstacle: () => void;
  placeObstacleAt: (point: GridPoint) => void;
  selectScenario: (scenario: string) => void;
};

const INITIAL_OBSTACLE_WAVE: GridPoint[] = [
  { x: 8, y: 4 },
  { x: 9, y: 4 },
  { x: 10, y: 4 },
  { x: 18, y: 8 },
  { x: 19, y: 8 },
  { x: 20, y: 8 },
  { x: 28, y: 5 },
  { x: 29, y: 6 },
  { x: 12, y: 15 },
  { x: 13, y: 15 },
  { x: 30, y: 18 },
  { x: 31, y: 18 }
];

const MOVING_OBSTACLE_WAVE: GridPoint[] = [
  { x: 16, y: 11 },
  { x: 17, y: 11 },
  { x: 26, y: 13 },
  { x: 27, y: 14 }
];

export function runSwarmScenario(scenario: string, actions: SwarmScenarioActions): void {
  actions.selectScenario(scenario);
  void actions.resetDemo().then(async () => {
    actions.selectScenario(scenario);

    if (scenario === "Network Outage") {
      await actions.startMissionFromCloud();
      window.setTimeout(() => actions.toggleNetwork(), 1500);
      window.setTimeout(() => actions.toggleNetwork(), 5500);
      return;
    }

    if (scenario === "Drone Failure") {
      await actions.startMissionFromCloud();
      window.setTimeout(() => actions.failDrone("D2"), 2500);
      return;
    }

    if (scenario === "Obstacle Scenario") {
      placeObstacleWave(actions, INITIAL_OBSTACLE_WAVE);
      await actions.startMissionFromCloud();
      window.setTimeout(() => placeObstacleWave(actions, MOVING_OBSTACLE_WAVE), 2200);
      return;
    }

    if (scenario === "Full Stress Demo") {
      await actions.startMissionFromCloud();
      window.setTimeout(() => actions.addObstacle(), 1600);
      window.setTimeout(() => actions.toggleNetwork(), 2200);
      window.setTimeout(() => actions.failDrone("D2"), 3000);
      window.setTimeout(() => actions.toggleNetwork(), 7000);
      return;
    }

    await actions.startMissionFromCloud();
  });
}

function placeObstacleWave(actions: SwarmScenarioActions, points: GridPoint[]): void {
  points.forEach((point) => actions.placeObstacleAt(point));
}
