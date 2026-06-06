import { useSwarmStore } from "../viewmodel/swarmViewModel";
import { StatusBadge } from "./StatusBadge";

export function MetricsPanel() {
  const {
    missionProgress,
    score,
    mqttConnected,
    circuitState,
    backendOnline,
    cacheCount,
    syncStatus,
    networkConditions
  } =
    useSwarmStore();
  const degraded = networkConditions.latencyMs > 0 || networkConditions.packetLossRate > 0;

  return (
    <section className="grid grid-cols-2 gap-2 lg:grid-cols-8">
      <StatusBadge label="Mission" value={`${missionProgress}%`} tone="green" />
      <StatusBadge label="Score" value={String(score)} tone="blue" />
      <StatusBadge label="Backend" value={backendOnline ? "Online" : "Down"} tone={backendOnline ? "green" : "red"} />
      <StatusBadge label="MQTT" value={mqttConnected ? "Connected" : "Offline"} tone={mqttConnected ? "green" : "red"} />
      <StatusBadge label="Circuit" value={circuitState} tone={circuitState === "open" ? "red" : circuitState === "half-open" ? "yellow" : "green"} />
      <StatusBadge label="Link" value={degraded ? `${networkConditions.latencyMs}ms/${Math.round(networkConditions.packetLossRate * 100)}%` : "Clear"} tone={degraded ? "yellow" : "gray"} />
      <StatusBadge label="Local Cache" value={String(cacheCount)} tone={cacheCount > 0 ? "yellow" : "gray"} />
      <StatusBadge label="Sync" value={syncStatus} tone={syncStatus === "offline" ? "red" : "blue"} />
    </section>
  );
}
