import { Crown, Plane } from "lucide-react";
import { useSwarmStore } from "../viewmodel/swarmViewModel";

export function DronePanel() {
  const drones = useSwarmStore((state) => state.drones);

  return (
    <section className="panel p-3">
      <h2 className="panel-title mb-3">Drone Swarm</h2>
      <div className="space-y-2">
        {drones.map((drone) => (
          <div
            key={drone.id}
            className="border border-stone-300 bg-[#fffef6] p-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                {drone.isLeader ? (
                  <Crown size={16} className="text-yellow-600" />
                ) : (
                  <Plane size={16} className="text-stone-500" />
                )}
                <span className="font-black">{drone.id}</span>
                <div className="ml-1 flex items-center gap-1">
                  {Array.from({ length: 5 }, (_, index) => {
                    const filledBars = Math.max(
                      0,
                      Math.min(5, Math.ceil(drone.battery / 20)),
                    );
                    const isFilled = index < filledBars;
                    return (
                      <span
                        key={`${drone.id}-battery-${index}`}
                        className={`h-2.5 w-3 border border-stone-300 ${isFilled ? (drone.battery < 20 ? "bg-red-500" : "bg-emerald-600") : "bg-stone-100"}`}
                      />
                    );
                  })}
                </div>
                <div className="ml-2 text-xs font-semibold tabular-nums text-stone-500">
                  {Math.round(drone.battery)}% · ({drone.x}, {drone.y})
                </div>
              </div>
              <span
                className={`text-xs font-black uppercase tracking-wide ${drone.status === "failed" ? "text-red-700" : "text-stone-500"}`}
              >
                {drone.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
