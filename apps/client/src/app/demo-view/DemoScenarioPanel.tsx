import { AlertTriangle, FlaskConical } from "lucide-react";
import { useSwarmStore } from "../../layers/mobile-base-station/viewmodel/swarmViewModel";

const scenarios = [
  "Normal Mission",
  "Obstacle Scenario",
  "Drone Failure",
  "Network Outage",
  "Full Stress Demo",
] as const;

export function DemoScenarioPanel() {
  const failDrone = useSwarmStore((state) => state.failDrone);
  const runScenario = useSwarmStore((state) => state.runScenario);
  const selectedScenario = useSwarmStore((state) => state.selectedScenario);

  return (
    <section className="panel p-3">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="panel-title">Demo Scenarios</h2>
        <span className="inline-flex items-center gap-1 border border-stone-300 bg-[#fffef6] px-2 py-1 text-[11px] font-black uppercase tracking-wide text-stone-600">
          <FlaskConical size={12} />
          {selectedScenario}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {["D1", "D2", "D3", "D4"].map((id) => (
          <button key={id} className="btn-danger" onClick={() => failDrone(id)}>
            <AlertTriangle size={13} /> {id}
          </button>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {scenarios.map((scenario) => (
          <button
            key={scenario}
            className="btn-ghost"
            onClick={() => runScenario(scenario)}
          >
            {scenario}
          </button>
        ))}
      </div>
    </section>
  );
}
