import { useEffect, useState } from "react";
import { useSwarmStore } from "../viewmodel/swarmViewModel";

export function EventLog() {
  const events = useSwarmStore((state) => state.events);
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
          <div className="panel-title">Event Log</div>
          <div className="mt-1 text-sm font-bold text-stone-800">
            Open full activity history
          </div>
        </div>
        <div className="rounded-full border border-stone-300 bg-[#fffef6] px-3 py-1 text-xs font-black text-stone-600">
          {events.length}
        </div>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/35 px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-label="Event log"
        >
          <div className="absolute inset-0" onClick={() => setOpen(false)} />
          <section className="panel relative z-10 flex max-h-[min(80vh,760px)] w-full max-w-3xl flex-col rounded-[24px] border-stone-300 bg-[#fbfaf0] shadow-[0_28px_80px_rgba(28,25,23,0.2)]">
            <div className="flex items-center justify-between gap-4 border-b border-stone-300 px-5 py-4">
              <div>
                <h2 className="panel-title">Event Log</h2>
                <div className="mt-1 text-sm font-bold text-stone-800">
                  Recent architecture and swarm activity
                </div>
              </div>
              <button
                type="button"
                aria-label="Close event log"
                className="rounded-full border border-stone-300 bg-[#fffef6] px-3 py-1.5 text-sm font-black text-stone-600 transition hover:bg-stone-100"
                onClick={() => setOpen(false)}
              >
                x
              </button>
            </div>

            <div className="panel-scroll min-h-0 flex-1 space-y-2 overflow-y-auto px-5 py-4">
              {events.length ? (
                events.map((event) => (
                  <div
                    key={event.id}
                    className="border border-stone-300 bg-[#fffef6] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-black ${event.priority === "critical" ? "text-red-700" : "text-sky-700"}`}
                      >
                        {event.type}
                      </span>
                      <span className="text-[11px] text-stone-400">
                        {new Date(event.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-semibold text-stone-500">
                      {event.source}
                      {event.target ? ` -> ${event.target}` : ""}
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-[#fffef6] px-4 py-10 text-center text-sm font-semibold text-stone-500">
                  No events yet.
                </div>
              )}
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}
