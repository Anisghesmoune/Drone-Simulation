import { createEvent, type CoverageCell, type MissionCommand } from "@daas/shared";
import {
  assignSectorsToGrid,
  createDrones,
  createGrid,
  createSectors,
  preserveObstacleLayout
} from "../../drone-swarm/domain/simulation";

export function prepareMissionStart(command: MissionCommand, existingGrid: CoverageCell[]) {
  const sectors = createSectors(command.fieldColumns, command.fieldRows);
  const grid = assignSectorsToGrid(
    preserveObstacleLayout(createGrid(command.fieldColumns, command.fieldRows), existingGrid),
    sectors
  );
  const drones = createDrones().map((drone) => ({
    ...drone,
    status: "moving" as const,
    assignedSectorId: sectors.find((sector) => sector.assignedDroneId === drone.id)?.id,
    lastHeartbeatAt: Date.now()
  }));

  return {
    missionId: command.missionId,
    sectors,
    grid,
    drones,
    event: createEvent("MISSION_START", "MobileBase", command, "normal", "DroneSwarm")
  };
}
