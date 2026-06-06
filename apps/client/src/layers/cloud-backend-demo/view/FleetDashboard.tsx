import { useShallow } from "zustand/react/shallow";
import { Cloud, Database, RadioTower, Route } from "lucide-react";
import { fleetScenarioOptions, useFleetStore } from "../viewmodel/fleetViewModel";
import { FleetControlPanel } from "./FleetControlPanel";
import { FleetEventLog } from "./FleetEventLog";
import { FleetMap } from "./FleetMap";
import { FleetMissionList } from "./FleetMissionList";

export function FleetDashboard() {
  const {
    farms,
    hubs,
    stations,
    orders,
    events,
    activeEvent,
    scenarioId,
    isRunning,
    autoDispatch,
    playScenario,
    pause,
    resume,
    step,
    reset,
    toggleAutoDispatch,
    createOrder,
    dispatchNextOrder,
    dispatchOrder,
    reassignOrder,
    injectOffline,
    restoreStation,
  } = useFleetStore(
    useShallow((state) => ({
      farms: state.farms,
      hubs: state.hubs,
      stations: state.stations,
      orders: state.orders,
      events: state.events,
      activeEvent: state.activeEvent,
      scenarioId: state.scenarioId,
      isRunning: state.isRunning,
      autoDispatch: state.autoDispatch,
      playScenario: state.playScenario,
      pause: state.pause,
      resume: state.resume,
      step: state.step,
      reset: state.reset,
      toggleAutoDispatch: state.toggleAutoDispatch,
      createOrder: state.createOrder,
      dispatchNextOrder: state.dispatchNextOrder,
      dispatchOrder: state.dispatchOrder,
      reassignOrder: state.reassignOrder,
      injectOffline: state.injectOffline,
      restoreStation: state.restoreStation,
    })),
  );

  const activeScenario =
    fleetScenarioOptions.find((scenario) => scenario.id === scenarioId) ??
    fleetScenarioOptions[0];
  const queuedCount = orders.filter(
    (order) => order.status === "queued",
  ).length;
  const movingCount = stations.filter(
    (station) => station.status === "moving" || station.status === "returning",
  ).length;
  const offlineCount = stations.filter(
    (station) => station.status === "offline",
  ).length;
  const onSiteCount = stations.filter(
    (station) => station.status === "on_site",
  ).length;
  const activeSource = activeEvent?.architectureEvent.source;

  return (
    <div className="grid min-h-0 gap-4 xl:grid-cols-[minmax(0,1fr)_430px]">
      <section className="flex min-w-0 flex-col gap-3">
        <div className="grid gap-2 md:grid-cols-4">
          <ArchitectureCard
            icon={Cloud}
            label="Cloud Backend"
            value={`${orders.length} client orders tracked`}
            active={activeSource === "Cloud"}
          />
          <ArchitectureCard
            icon={RadioTower}
            label="MQTT Event Bus"
            value={
              autoDispatch ? "Auto dispatch active" : "Manual command mode"
            }
            active={activeSource === "MQTT"}
          />
          <ArchitectureCard
            icon={Database}
            label="Mobile Stations"
            value={`${offlineCount} offline · ${onSiteCount} on site`}
            active={activeSource === "MobileBase"}
          />
          <ArchitectureCard
            icon={Route}
            label="Dispatch Routes"
            value={`${movingCount} vans moving`}
            active={activeSource === "DroneSwarm"}
          />
        </div>
        <section className="panel grid gap-3 p-3 md:grid-cols-[220px_1fr]">
          <div>
            <div className="panel-title">Fleet Scenario</div>
            <div className="mt-1 text-sm font-black text-stone-950">
              {activeEvent?.title ?? activeScenario.label}
            </div>
            <div
              className={`mt-2 inline-flex border px-2 py-1 text-[11px] font-black uppercase tracking-wide ${activeEvent?.architectureEvent.priority === "critical" ? "border-red-300 bg-red-50 text-red-800" : "border-sky-300 bg-sky-50 text-sky-800"}`}
            >
              {(
                activeEvent?.architectureEvent.type ?? "MISSION_CREATED"
              ).replaceAll("_", " ")}
            </div>
          </div>
          <div className="flex min-w-0 items-center border border-stone-300 bg-[#fffef6] px-3 py-2 text-sm font-bold leading-snug text-stone-700">
            {activeEvent?.detail ?? activeScenario.description}
          </div>
        </section>
        <FleetMap
          farms={farms}
          hubs={hubs}
          stations={stations}
          orders={orders}
        />
      </section>
      <aside className="flex min-h-0 flex-col gap-3">
        <FleetControlPanel
          farms={farms}
          stations={stations}
          scenarios={fleetScenarioOptions}
          activeScenarioId={scenarioId}
          isRunning={isRunning}
          autoDispatch={autoDispatch}
          queuedCount={queuedCount}
          onPlayScenario={playScenario}
          onPause={pause}
          onResume={resume}
          onStep={step}
          onReset={reset}
          onToggleAutoDispatch={toggleAutoDispatch}
          onCreateOrder={createOrder}
          onDispatchNext={dispatchNextOrder}
          onInjectOffline={injectOffline}
          onRestoreStation={restoreStation}
        />
        <FleetMissionList
          farms={farms}
          orders={orders}
          stations={stations}
          onDispatch={dispatchOrder}
          onReassign={reassignOrder}
          onInjectOffline={injectOffline}
          onRestoreStation={restoreStation}
        />
        <FleetEventLog events={events} />
      </aside>
    </div>
  );
}

function ArchitectureCard({
  icon: Icon,
  label,
  value,
  active = false,
}: {
  icon: typeof Cloud;
  label: string;
  value: string;
  active?: boolean;
}) {
  return (
    <div
      className={`panel px-3 py-3 ${active ? "border-sky-500 bg-sky-50" : ""}`}
    >
      <div className="flex items-center gap-2 text-stone-500">
        <Icon size={16} />
        <span className="panel-title">{label}</span>
      </div>
      <div className="mt-2 text-sm font-black text-stone-950">{value}</div>
    </div>
  );
}
