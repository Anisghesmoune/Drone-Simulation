import type { DroneState } from "@daas/shared";

export function detectTimedOutFailures(
  drones: DroneState[],
  pendingFailureIds: Set<string>,
  now: number,
  timeoutMs: number
): string[] {
  return drones
    .filter((drone) => drone.status === "failed" && pendingFailureIds.has(drone.id))
    .filter((drone) => now - drone.lastHeartbeatAt > timeoutMs)
    .map((drone) => drone.id);
}
