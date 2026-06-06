import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Navigation,
  RadioTower,
  WifiOff,
} from "lucide-react";
import type {
  ClientFarm,
  FleetOrder,
  FleetOrderStatus,
  FleetStation,
  FleetStationStatus,
} from "../viewmodel/fleetViewModel";

const statusCopy: Record<FleetOrderStatus, string> = {
  queued: "Queued",
  in_route: "In route",
  active: "On site",
  offline: "Connection lost",
  returning: "Returning",
  completed: "Completed",
};

const stationCopy: Record<FleetStationStatus, string> = {
  idle: "Idle",
  moving: "Moving",
  on_site: "On site",
  offline: "Offline",
  returning: "Returning",
};

const statusClass: Record<FleetOrderStatus, string> = {
  queued: "border-stone-300 bg-stone-100 text-stone-700",
  in_route: "border-amber-300 bg-amber-100 text-amber-800",
  active: "border-emerald-300 bg-emerald-100 text-emerald-800",
  offline: "border-red-400 bg-red-50 text-red-800",
  returning: "border-sky-300 bg-sky-100 text-sky-800",
  completed: "border-emerald-300 bg-emerald-50 text-emerald-800",
};

type FleetMissionListProps = {
  farms: ClientFarm[];
  orders: FleetOrder[];
  stations: FleetStation[];
  onDispatch: (orderId: string) => void;
  onReassign: (orderId: string) => void;
  onInjectOffline: (stationId: string) => void;
  onRestoreStation: (stationId: string) => void;
};

export function FleetMissionList({
  farms,
  orders,
  stations,
  onDispatch,
  onReassign,
  onInjectOffline,
  onRestoreStation,
}: FleetMissionListProps) {
  const ordered = [...orders].sort(
    (left, right) =>
      statusRank[left.status] - statusRank[right.status] ||
      right.requestedAt - left.requestedAt,
  );
  const activeCount = ordered.filter(
    (order) => order.status === "active",
  ).length;
  const offlineCount = stations.filter(
    (station) => station.status === "offline",
  ).length;
  const droneCount = stations.reduce(
    (total, station) => total + station.droneCount,
    0,
  );

  return (
    <div className="flex flex-col gap-3">
      <section className="panel p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-stone-950">
              Fleet Operations
            </h2>
            <p className="panel-title mt-1">Blida / Mitidja regional view</p>
          </div>
          <div className="border border-emerald-800 bg-emerald-100 p-2 text-emerald-800">
            <RadioTower size={19} />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <FleetKpi label="Active" value={String(activeCount)} tone="green" />
          <FleetKpi label="Drones" value={String(droneCount)} tone="blue" />
          <FleetKpi
            label="Offline"
            value={String(offlineCount)}
            tone={offlineCount > 0 ? "red" : "gray"}
          />
        </div>
      </section>

      <section className="panel panel-scroll flex max-h-[46vh] flex-col gap-3 overflow-auto p-3">
        <h2 className="panel-title px-1">Orders In Flight</h2>
        {ordered.map((order) => {
          const farm = farms.find((item) => item.id === order.farmId);
          const station = order.assignedStationId
            ? stations.find((item) => item.id === order.assignedStationId)
            : undefined;
          if (!farm) return null;

          const canDispatch = order.status === "queued";
          const canReassign = order.status === "offline";
          const canDropLink = Boolean(
            station &&
            station.status !== "offline" &&
            (order.status === "in_route" || order.status === "active"),
          );
          const canRestore = Boolean(station && station.status === "offline");

          return (
            <article
              key={order.id}
              className="border border-stone-300 bg-[#fffef6] p-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-black text-stone-950">{order.title}</h3>
                  <p className="text-sm text-stone-600">
                    {farm.name} · {farm.crop} · {farm.hectares} ha
                  </p>
                </div>
                <span
                  className={`shrink-0 border px-2 py-1 text-[11px] font-black uppercase tracking-wide ${statusClass[order.status]}`}
                >
                  {statusCopy[order.status]}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 text-sm">
                <span className="inline-flex items-center gap-2 text-stone-700">
                  {!station ? (
                    <ArrowLeftRight size={15} />
                  ) : station.status === "offline" ? (
                    <WifiOff size={15} />
                  ) : station.status === "moving" ? (
                    <Navigation size={15} />
                  ) : (
                    <ArrowLeftRight size={15} />
                  )}
                  {station?.name ?? "Awaiting assignment"}
                </span>
                <span className="font-semibold text-stone-700">
                  {station ? stationCopy[station.status] : "Queued"}
                </span>
              </div>

              <div className="mt-3 h-2 bg-stone-200">
                <div
                  className="h-2 bg-emerald-600"
                  style={{ width: `${order.progress}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-stone-500">
                <span>{station?.droneCount ?? 0} drones assigned</span>
                <span className="font-black tabular-nums text-stone-700">
                  {station && station.etaMinutes > 0
                    ? `${station.etaMinutes} min ETA`
                    : order.status === "queued"
                      ? "Awaiting dispatch"
                      : order.status === "active"
                        ? "On site"
                        : "Ready"}
                </span>
              </div>

              {station?.status === "offline" ? (
                <div className="mt-3 flex items-center gap-2 border border-red-400 bg-red-50 px-2 py-2 text-xs font-bold text-red-800">
                  <AlertTriangle size={14} />
                  Telemetry cached at mobile station until reconnection.
                </div>
              ) : order.status === "active" ? (
                <div className="mt-3 flex items-center gap-2 border border-emerald-300 bg-emerald-50 px-2 py-2 text-xs font-bold text-emerald-800">
                  <CheckCircle2 size={14} />
                  Spraying telemetry streaming to cloud dashboard.
                </div>
              ) : null}

              <div className="mt-3 flex flex-wrap gap-2">
                {canDispatch ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => onDispatch(order.id)}
                  >
                    Dispatch Van
                  </button>
                ) : null}
                {canReassign ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => onReassign(order.id)}
                  >
                    Reassign Van
                  </button>
                ) : null}
                {canDropLink && station ? (
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={() => onInjectOffline(station.id)}
                  >
                    Simulate Outage
                  </button>
                ) : null}
                {canRestore && station ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => onRestoreStation(station.id)}
                  >
                    Restore Link
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}

const statusRank: Record<FleetOrderStatus, number> = {
  offline: 0,
  active: 1,
  in_route: 2,
  queued: 3,
  returning: 4,
  completed: 5,
};

function FleetKpi({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "green" | "blue" | "red" | "gray";
}) {
  const color = {
    green: "border-emerald-300 bg-emerald-50 text-emerald-900",
    blue: "border-sky-300 bg-sky-50 text-sky-900",
    red: "border-red-400 bg-red-50 text-red-900",
    gray: "border-stone-300 bg-stone-100 text-stone-800",
  }[tone];

  return (
    <div className={`border px-3 py-2 ${color}`}>
      <div className="text-[10px] font-black uppercase tracking-[0.14em] opacity-70">
        {label}
      </div>
      <div className="data-value text-xl">{value}</div>
    </div>
  );
}
