import { useEffect, useState } from "react";
import type { FleetActivityEvent } from "../viewmodel/fleetViewModel";

type FleetEventLogProps = {
  events: FleetActivityEvent[];
};

export function FleetEventLog({ events }: FleetEventLogProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="panel flex w-full items-center justify-between gap-3 p-3 text-left transition hover:bg-[#f5f2e4]"
        onClick={() => setOpen(true)}
      >
        <div>
          <div className="panel-title">Architecture Event Log</div>
          <div className="mt-1 text-sm font-bold text-stone-800">
            Open fleet activity and architecture flow
          </div>
        </div>
        <div className="rounded-full border border-stone-300 bg-[#fffef6] px-3 py-1 text-xs font-black text-stone-600">
          {events.length}
        </div>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-40 overflow-y-auto bg-stone-950/35 px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-label="Fleet architecture event log"
        >
          <div className="absolute inset-0" onClick={() => setOpen(false)} />
          <section className="panel relative z-10 mx-auto my-auto flex max-h-[min(80vh,760px)] w-full max-w-3xl flex-col rounded-[24px] border-stone-300 bg-[#fbfaf0] shadow-[0_28px_80px_rgba(28,25,23,0.2)]">
            <div className="flex items-center justify-between gap-4 border-b border-stone-300 px-5 py-4">
              <div>
                <h2 className="panel-title">Architecture Event Log</h2>
                <div className="mt-1 text-sm font-bold text-stone-800">
                  Recent fleet operations and architecture events
                </div>
              </div>
              <button
                type="button"
                aria-label="Close fleet event log"
                className="rounded-full border border-stone-300 bg-[#fffef6] px-3 py-1.5 text-sm font-black text-stone-600 transition hover:bg-stone-100"
                onClick={() => setOpen(false)}
              >
                x
              </button>
            </div>

            <div className="panel-scroll min-h-0 flex-1 space-y-2 overflow-y-auto px-5 py-4">
              {events.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-[#fffef6] px-4 py-10 text-center text-sm font-semibold text-stone-500">
                  Run a scenario or create an order to populate the fleet event
                  stream.
                </div>
              ) : (
                events.map((entry) => (
                  <article
                    key={entry.id}
                    className="border border-stone-300 bg-[#fffef6] p-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-black text-stone-950">
                          {entry.title}
                        </div>
                        <div className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
                          {entry.architectureEvent.source}
                          {entry.architectureEvent.target
                            ? ` -> ${entry.architectureEvent.target}`
                            : ""}
                          {" · "}
                          {entry.architectureEvent.type.replaceAll("_", " ")}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 border px-2 py-1 text-[10px] font-black uppercase tracking-[0.14em] ${
                          entry.architectureEvent.priority === "critical"
                            ? "border-red-300 bg-red-50 text-red-800"
                            : "border-sky-300 bg-sky-50 text-sky-800"
                        }`}
                      >
                        {entry.architectureEvent.priority}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-semibold leading-snug text-stone-700">
                      {entry.detail}
                    </p>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}
