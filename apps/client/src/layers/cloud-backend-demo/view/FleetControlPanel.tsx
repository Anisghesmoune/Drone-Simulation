import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, StepForward, Truck } from "lucide-react";
import type {
  ClientFarm,
  FleetScenarioDefinition,
  FleetScenarioId,
  FleetStation,
  FleetTask,
} from "../viewmodel/fleetViewModel";

type FleetControlPanelProps = {
  farms: ClientFarm[];
  stations: FleetStation[];
  scenarios: FleetScenarioDefinition[];
  activeScenarioId: FleetScenarioId;
  isRunning: boolean;
  autoDispatch: boolean;
  queuedCount: number;
  onPlayScenario: (scenarioId: FleetScenarioId) => void;
  onPause: () => void;
  onResume: () => void;
  onStep: () => void;
  onReset: () => void;
  onToggleAutoDispatch: () => void;
  onCreateOrder: (farmId: string, task: FleetTask) => void;
  onDispatchNext: () => void;
  onInjectOffline: (stationId: string) => void;
  onRestoreStation: (stationId: string) => void;
};

export function FleetControlPanel({
  farms,
  stations,
  scenarios,
  activeScenarioId,
  isRunning,
  autoDispatch,
  queuedCount,
  onPlayScenario,
  onPause,
  onResume,
  onStep,
  onReset,
  onToggleAutoDispatch,
  onCreateOrder,
  onDispatchNext,
  onInjectOffline,
  onRestoreStation,
}: FleetControlPanelProps) {
  const [selectedFarmId, setSelectedFarmId] = useState(farms[0]?.id ?? "");
  const [selectedTask, setSelectedTask] = useState<FleetTask>("spraying");

  useEffect(() => {
    if (!farms.some((farm) => farm.id === selectedFarmId)) {
      setSelectedFarmId(farms[0]?.id ?? "");
    }
  }, [farms, selectedFarmId]);

  const playbackLabel = isRunning ? "Pause" : "Start";

  return (
    <section className="panel p-4">
      <div>
        <h2 className="text-base font-black text-stone-950">Fleet Controls</h2>
        <p className="panel-title mt-1">
          Scenario playback and dispatch commands
        </p>
      </div>

      <div className="mt-4 grid gap-3">
        <label className="grid gap-2">
          <span className="panel-title">Scenario</span>
          <select
            className="border border-stone-300 bg-[#fffef6] px-3 py-2 text-sm font-bold text-stone-800"
            value={activeScenarioId}
            onChange={(event) =>
              onPlayScenario(event.target.value as FleetScenarioId)
            }
          >
            {scenarios.map((scenario) => (
              <option key={scenario.id} value={scenario.id}>
                {scenario.label}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={isRunning ? onPause : onResume}
          >
            {isRunning ? <Pause size={15} /> : <Play size={15} />}
            {playbackLabel}
          </button>
          <button type="button" className="btn-secondary" onClick={onStep}>
            <StepForward size={15} />
            Step
          </button>
          <button type="button" className="btn-secondary" onClick={onReset}>
            <RotateCcw size={15} />
            Reset
          </button>
          <button
            type="button"
            className={autoDispatch ? "btn-primary" : "btn-secondary"}
            onClick={onToggleAutoDispatch}
          >
            <Truck size={15} />
            {autoDispatch ? "Auto" : "Manual"}
          </button>
        </div>

        <div className="border border-stone-300 bg-[#fffef6] p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="panel-title">Client Orders</div>
              <div className="mt-1 text-sm font-bold text-stone-700">
                Create requests and let the mobile base respond.
              </div>
            </div>
            <button
              type="button"
              className="btn-ghost"
              onClick={onDispatchNext}
              disabled={queuedCount === 0}
            >
              Dispatch Oldest
            </button>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_140px_auto]">
            <select
              className="border border-stone-300 bg-[#fffef6] px-3 py-2 text-sm font-bold text-stone-800"
              value={selectedFarmId}
              onChange={(event) => setSelectedFarmId(event.target.value)}
            >
              {farms.map((farm) => (
                <option key={farm.id} value={farm.id}>
                  {farm.name}
                </option>
              ))}
            </select>
            <select
              className="border border-stone-300 bg-[#fffef6] px-3 py-2 text-sm font-bold text-stone-800"
              value={selectedTask}
              onChange={(event) =>
                setSelectedTask(event.target.value as FleetTask)
              }
            >
              <option value="spraying">Spraying</option>
              <option value="imaging">Imaging</option>
              <option value="diagnostics">Diagnostics</option>
            </select>
            <button
              type="button"
              className="btn-primary"
              onClick={() => onCreateOrder(selectedFarmId, selectedTask)}
              disabled={!selectedFarmId}
            >
              Add Order
            </button>
          </div>
        </div>

        <div className="border border-stone-300 bg-[#fffef6] p-3">
          <div className="panel-title">Station Failover</div>
          <div className="mt-2 grid gap-2">
            {stations.map((station) => (
              <div
                key={station.id}
                className="flex items-center justify-between gap-3 border border-stone-200 px-3 py-2"
              >
                <div>
                  <div className="text-sm font-black text-stone-900">
                    {station.name}
                  </div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                    {station.status.replaceAll("_", " ")}
                  </div>
                </div>
                {station.status === "offline" ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => onRestoreStation(station.id)}
                  >
                    Restore Link
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={() => onInjectOffline(station.id)}
                  >
                    Simulate Outage
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
