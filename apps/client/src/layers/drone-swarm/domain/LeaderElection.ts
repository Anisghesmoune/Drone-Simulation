import type { ArchitectureEvent, DroneState } from "@daas/shared";
import { createEvent } from "@daas/shared";
import { electLeader } from "./simulation";

export function electTemporaryLeader(drones: DroneState[]): {
  drones: DroneState[];
  event?: ArchitectureEvent;
} {
  const leader = electLeader(drones);
  if (!leader) return { drones };

  return {
    drones: drones.map((drone) => ({ ...drone, isLeader: drone.id === leader.id })),
    event: createEvent("LEADER_ELECTED", "DroneSwarm", { leaderId: leader.id }, "critical")
  };
}
