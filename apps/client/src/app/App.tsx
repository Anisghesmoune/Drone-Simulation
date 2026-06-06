import { useEffect, useState } from "react";
import { Sprout } from "lucide-react";
import { ArchitecturePanel } from "./demo-view/ArchitecturePanel";
import { DemoScenarioPanel } from "./demo-view/DemoScenarioPanel";
import { FleetDashboard } from "../layers/cloud-backend-demo/view/FleetDashboard";
import { useFleetStore } from "../layers/cloud-backend-demo/viewmodel/fleetViewModel";
import { ControlPanel } from "../layers/mobile-base-station/view/ControlPanel";
import { DronePanel } from "../layers/mobile-base-station/view/DronePanel";
import { EventLog } from "../layers/mobile-base-station/view/EventLog";
import { MetricsPanel } from "../layers/mobile-base-station/view/MetricsPanel";
import { PhaserGame } from "../layers/mobile-base-station/view/PhaserGame";
import { useSwarmStore } from "../layers/mobile-base-station/viewmodel/swarmViewModel";
import { AppTabs, type AppTab } from "./AppTabs";

export function App() {
  const initialize = useSwarmStore((state) => state.initialize);
  const initializeFleet = useFleetStore((state) => state.initialize);
  const destroyFleet = useFleetStore((state) => state.destroy);
  const [activeTab, setActiveTab] = useState<AppTab>("fleet");

  useEffect(() => {
    initialize();
    initializeFleet();

    return () => {
      destroyFleet();
    };
  }, [destroyFleet, initialize, initializeFleet]);

  return (
    <main className="min-h-screen bg-[#ecebd7] text-stone-900">
      <header className="border-b border-stone-300 bg-[#fbfaf0] px-4 py-3">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center border border-emerald-800 bg-emerald-100">
              <Sprout size={22} className="text-emerald-800" />
            </div>
            <div>
              <h1 className="text-lg font-black">
                DaaS Swarm Mission Simulator
              </h1>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-stone-500">
                Cloud Backend · MQTT · Mobile Base Station · P2P Drone Swarm
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <AppTabs activeTab={activeTab} onChange={setActiveTab} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1600px] p-4">
        {activeTab === "fleet" ? (
          <FleetDashboard />
        ) : (
          <div className="grid gap-3 xl:grid-cols-[1fr_390px]">
            <section className="flex min-w-0 flex-col gap-3">
              <MetricsPanel />
              <ArchitecturePanel variant="compact" />
              <PhaserGame />
            </section>

            <aside className="flex max-h-[calc(100vh-116px)] min-h-0 flex-col gap-3">
              <ControlPanel />
              <DemoScenarioPanel />
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-1">
                <DronePanel />
              </div>
              <EventLog />
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
