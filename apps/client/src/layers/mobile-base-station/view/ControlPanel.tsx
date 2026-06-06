import {
  CloudOff,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Route,
  Wifi,
} from "lucide-react";
import { useSwarmStore } from "../viewmodel/swarmViewModel";

export function ControlPanel() {
  const {
    startMissionFromCloud,
    pauseMission,
    resumeMission,
    addObstacle,
    toggleNetwork,
    toggleNetworkDegradation,
    toggleObstaclePlacement,
    resetDemo,
    missionRunning,
    missionPaused,
    mqttConnected,
    obstaclePlacementEnabled,
    networkConditions,
  } = useSwarmStore();
  const linkDegraded = networkConditions.latencyMs > 0 || networkConditions.packetLossRate > 0;

  const primaryActionLabel =
    missionRunning && !missionPaused ? "Pause" : "Start";
  const primaryActionIcon =
    missionRunning && !missionPaused ? <Pause size={15} /> : <Play size={15} />;
  const handlePrimaryAction = () => {
    if (missionRunning && !missionPaused) {
      pauseMission();
      return;
    }

    void startMissionFromCloud();
  };

  return (
    <section className="panel p-3">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="panel-title">Mission Controls</h2>
        <span className="border border-stone-300 bg-[#fffef6] px-2 py-1 text-[11px] font-black uppercase tracking-wide text-stone-600">
          Mobile Base
        </span>
      </div>
      <div className="grid gap-2">
        <div className="grid grid-cols-3 gap-2">
          <button
            className="btn-primary px-2"
            onClick={handlePrimaryAction}
            disabled={missionPaused}
          >
            {primaryActionIcon} {primaryActionLabel}
          </button>
          <button
            className="btn-secondary px-2"
            onClick={resumeMission}
            disabled={!missionPaused}
          >
            <Play size={15} /> Continue
          </button>
          <button
            className="btn-secondary px-2"
            onClick={() => void resetDemo()}
          >
            <RotateCcw size={15} /> Reset
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button className="btn-secondary" onClick={toggleNetwork}>
            {mqttConnected ? <CloudOff size={15} /> : <Wifi size={15} />}
            {mqttConnected ? "Go Offline" : "Reconnect"}
          </button>
          <button
            className={
              obstaclePlacementEnabled ? "btn-primary" : "btn-secondary"
            }
            onClick={toggleObstaclePlacement}
          >
            <Route size={15} /> Place
          </button>
          <button className="btn-secondary" onClick={addObstacle}>
            <Route size={15} /> Obstacle
          </button>
        </div>
        <button
          className={linkDegraded ? "btn-primary" : "btn-secondary"}
          onClick={toggleNetworkDegradation}
        >
          <Gauge size={15} />
          {linkDegraded ? "Clear Link" : "Degrade Link"}
        </button>
      </div>
    </section>
  );
}
