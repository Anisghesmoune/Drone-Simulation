import { RadioTower, WifiOff } from "lucide-react";
import { demoAssets } from "../../../shared/demo/assets";
import { blidaMap } from "../../../shared/demo/blidaMap";
import {
  getRouteGeometry,
  type ClientFarm,
  type FleetOrder,
  type FleetStation,
  pointOnQuadratic,
  type RegionalHub,
} from "../viewmodel/fleetViewModel";

type FleetMapProps = {
  farms: ClientFarm[];
  hubs: RegionalHub[];
  stations: FleetStation[];
  orders: FleetOrder[];
};

const stationTone: Record<FleetStation["status"], string> = {
  idle: "#57534e",
  moving: "#d97706",
  on_site: "#16a34a",
  offline: "#dc2626",
  returning: "#2563eb",
};

export function FleetMap({ farms, hubs, stations, orders }: FleetMapProps) {
  const hub = hubs[0];

  return (
    <section className="map-shell overflow-hidden border border-stone-300 bg-[#e9edc6]">
      <svg
        viewBox={`0 0 ${blidaMap.width} ${blidaMap.height}`}
        role="img"
        aria-label="Blida fleet operations map"
        className="h-full min-h-[560px] w-full"
      >
        <defs>
          <pattern
            id="orchardPattern"
            width="54"
            height="54"
            patternUnits="userSpaceOnUse"
          >
            <rect width="54" height="54" fill="#e9edc6" />
            <path
              d="M0 54 L54 0"
              stroke="#d5dc94"
              strokeWidth="1.2"
              opacity="0.55"
            />
            <path
              d="M-12 20 L20 -12 M34 66 L66 34"
              stroke="#f5f0c8"
              strokeWidth="1"
              opacity="0.8"
            />
            <circle cx="13" cy="16" r="2.4" fill="#809b3e" opacity="0.54" />
            <circle cx="39" cy="33" r="2.1" fill="#9aae4d" opacity="0.5" />
          </pattern>
          <pattern
            id="gridPattern"
            width="90"
            height="90"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M90 0 H0 V90"
              fill="none"
              stroke="#8b7d48"
              strokeWidth="1"
              opacity="0.12"
            />
          </pattern>
          <filter id="softShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow
              dx="0"
              dy="7"
              stdDeviation="6"
              floodColor="#35522c"
              floodOpacity="0.18"
            />
          </filter>
        </defs>

        <rect
          width={blidaMap.width}
          height={blidaMap.height}
          fill="url(#orchardPattern)"
        />
        <rect
          width={blidaMap.width}
          height={blidaMap.height}
          fill="url(#gridPattern)"
        />
        <g opacity="0.22">
          <ellipse cx="185" cy="170" rx="120" ry="55" fill="#c8d978" />
          <ellipse cx="660" cy="190" rx="135" ry="70" fill="#d7c86d" />
          <ellipse cx="525" cy="500" rx="175" ry="58" fill="#b9cf75" />
          <ellipse cx="205" cy="455" rx="150" ry="64" fill="#e2d488" />
        </g>
        <rect
          x="1.5"
          y="1.5"
          width={blidaMap.width - 3}
          height={blidaMap.height - 3}
          fill="none"
          stroke="#9a8f56"
          strokeWidth="3"
          opacity="0.42"
        />

        {blidaMap.labels.map((label) => (
          <text
            key={label.text}
            x={label.x}
            y={label.y}
            className="fill-stone-600 text-[13px] font-black tracking-[0.16em]"
          >
            {label.text}
          </text>
        ))}

        {orders
          .filter((order) => order.status !== "completed")
          .map((order) => {
            const farm = farms.find((item) => item.id === order.farmId);
            if (!farm || !hub) return null;
            const station = order.assignedStationId
              ? stations.find((item) => item.id === order.assignedStationId)
              : undefined;
            const route = getRouteGeometry(hub, farm);
            const path = `M ${route.start.x} ${route.start.y} Q ${route.control.x} ${route.control.y} ${route.end.x} ${route.end.y}`;
            const stroke = station ? stationTone[station.status] : "#78716c";
            const opacity = order.status === "queued" ? 0.38 : 0.62;

            return (
              <g key={order.id}>
                <path
                  d={path}
                  fill="none"
                  stroke={stroke}
                  strokeDasharray={order.status === "queued" ? "4 10" : "7 9"}
                  strokeLinecap="round"
                  strokeWidth="3"
                  opacity={opacity}
                />
              </g>
            );
          })}

        {farms.map((farm) => {
          const farmOrders = orders.filter((order) => order.farmId === farm.id);
          const queuedCount = farmOrders.filter(
            (order) => order.status === "queued",
          ).length;
          const activeCount = farmOrders.filter(
            (order) => order.status === "active",
          ).length;
          const offlineCount = farmOrders.filter(
            (order) => order.status === "offline",
          ).length;

          return (
            <g
              key={farm.id}
              transform={`translate(${farm.x} ${farm.y})`}
              filter="url(#softShadow)"
            >
              {farm.active ? (
                <circle r="24" fill="#65a30d" opacity="0.16" />
              ) : null}
              {queuedCount > 0 ? (
                <circle r="31" fill="#f59e0b" opacity="0.12" />
              ) : null}
              {offlineCount > 0 ? (
                <circle r="36" fill="#dc2626" opacity="0.11" />
              ) : null}
              <image
                href={demoAssets.farmMarker}
                x="-15"
                y="-15"
                width="30"
                height="31"
                preserveAspectRatio="xMidYMid meet"
              />
              {activeCount > 0 ? (
                <g transform="translate(22 -28)">
                  <circle
                    r="15"
                    fill="#dcfce7"
                    stroke="#16a34a"
                    strokeWidth="2"
                  />
                  <image
                    href={demoAssets.drone}
                    x="-17"
                    y="-11"
                    width="34"
                    height="22"
                    preserveAspectRatio="xMidYMid meet"
                  />
                </g>
              ) : null}
              {queuedCount > 0 ? (
                <g transform="translate(-24 -28)">
                  <rect
                    width="26"
                    height="18"
                    rx="6"
                    fill="#fff7ed"
                    stroke="#fb923c"
                  />
                  <text
                    x="13"
                    y="12"
                    textAnchor="middle"
                    className="fill-orange-700 text-[10px] font-black"
                  >
                    +{queuedCount}
                  </text>
                </g>
              ) : null}
              <text
                y="34"
                textAnchor="middle"
                className="fill-stone-700 text-[11px] font-semibold"
              >
                {farm.name.split(" ")[0]}
              </text>
            </g>
          );
        })}

        {hubs.map((hubItem) => (
          <g
            key={hubItem.id}
            transform={`translate(${hubItem.x} ${hubItem.y})`}
            filter="url(#softShadow)"
          >
            <circle r="43" fill="#fffdf5" stroke="#d8c88e" strokeWidth="3" />
            <image
              href={demoAssets.hub}
              x="-31"
              y="-16"
              width="62"
              height="32"
              preserveAspectRatio="xMidYMid meet"
            />
            <text
              y="38"
              textAnchor="middle"
              className="fill-stone-800 text-[11px] font-black"
            >
              CENTRAL HUB
            </text>
          </g>
        ))}

        {stations.map((station) => {
          const farm = station.routeFarmId
            ? farms.find((item) => item.id === station.routeFarmId)
            : undefined;
          const stationHub =
            hubs.find((item) => item.id === station.hubId) ?? hub;
          const route =
            farm && stationHub ? getRouteGeometry(stationHub, farm) : undefined;
          const angle =
            route &&
            (station.status === "moving" || station.status === "returning")
              ? rotationAlongQuadratic(
                  route,
                  station.status === "returning"
                    ? 1 - station.routeProgress
                    : station.routeProgress,
                  station.status === "returning",
                )
              : 0;

          return (
            <g
              key={station.id}
              transform={`translate(${station.x} ${station.y})`}
              filter="url(#softShadow)"
            >
              <image
                href={demoAssets.vanMobileStation}
                x="-9"
                y="-19"
                width="18"
                height="38"
                preserveAspectRatio="xMidYMid meet"
                transform={`rotate(${angle})`}
              />
              {station.status !== "offline" ? (
                <g transform="translate(16 14)">
                  <circle r="9" fill="#f8fafc" />
                  <RadioTower
                    size={12}
                    x={-6}
                    y={-6}
                    color={stationTone[station.status]}
                    strokeWidth={2.5}
                  />
                </g>
              ) : (
                <g transform="translate(16 14)">
                  <circle r="9" fill="#fff1f2" />
                  <WifiOff
                    size={12}
                    x={-6}
                    y={-6}
                    color={stationTone.offline}
                    strokeWidth={2.8}
                  />
                </g>
              )}
              <text
                y="34"
                textAnchor="middle"
                className="fill-stone-800 text-[11px] font-bold"
              >
                {station.name}
              </text>
              {station.etaMinutes > 0 ? (
                <g transform="translate(24 -29)">
                  <rect
                    width="48"
                    height="20"
                    rx="6"
                    fill="#fffdf5"
                    stroke="#d8c88e"
                  />
                  <text
                    x="24"
                    y="13"
                    textAnchor="middle"
                    className="fill-stone-700 text-[9px] font-bold"
                  >
                    {station.etaMinutes} min
                  </text>
                </g>
              ) : null}
            </g>
          );
        })}
      </svg>
    </section>
  );
}

function rotationAlongQuadratic(
  route: ReturnType<typeof getRouteGeometry>,
  t: number,
  reverse: boolean,
): number {
  const u = 1 - t;
  const dx =
    2 * u * (route.control.x - route.start.x) +
    2 * t * (route.end.x - route.control.x);
  const dy =
    2 * u * (route.control.y - route.start.y) +
    2 * t * (route.end.y - route.control.y);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  return reverse ? angle + 180 : angle;
}
