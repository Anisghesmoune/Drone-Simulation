# Codex Handoff

## Goal
Build a local DaaS Swarm Mission Simulator that faithfully demonstrates the project architecture from `context/architecture.md`, `context/system.md`, and `context/sim.md`.

The prototype should show four layers clearly:
- Cloud Backend: Express layered backend with SQLite-like persistence.
- MQTT Communication: real local Aedes broker plus MQTT.js clients and documented topics.
- Mobile Base Station: React/Zustand MVVM-style ViewModel with IndexedDB offline queue.
- Drone Swarm: simulated P2P/Event-Bus mesh behavior with heartbeat, failure detection, leader election, redistribution, obstacle-aware movement, and offline sync.

## Current State
The MVP exists and has been improved to address the architecture review findings.

What currently works:
- `npm run dev` runs the shared package watcher, server, MQTT broker, and client.
- Client: `http://localhost:5173`
- Backend health: `http://localhost:4000/api/health`
- MQTT WebSocket: `ws://localhost:4000/mqtt`
- MQTT TCP: `mqtt://localhost:1883`
- Mission start goes Cloud REST -> MQTT command -> Mobile Base Station -> simulated swarm.
- Drones move through sector assignments and emit telemetry.
- Obstacle-aware pathfinding uses `easystarjs`; drones route around obstacles.
- Obstacle placement mode exists via the `Place` button, and deterministic obstacle insertion exists via `Obstacle`.
- Failure detection is heartbeat-timeout based.
- Leader election chooses the highest-battery active drone.
- Failed/returning drones are excluded from redistribution.
- Offline mode queues outgoing MQTT messages in IndexedDB and replays them in batches on reconnect.
- Backend exposes:
  - `GET /api/health`
  - `POST /api/missions`
  - `GET /api/missions`
  - `GET /api/dashboard`
  - `GET /api/telemetry?limit=25`
  - `GET /api/alerts?limit=25`
  - `GET /api/sync-batches?limit=25`
  - `POST /api/demo/reset`
- Backend database path now resolves to `apps/server/data/daas.sqlite` from the server source location, not from `process.cwd()`.
- README has been updated with the improved demo script and MQTT durability note.

Verification passed:
- `npm run typecheck`
- `npm test`
- `npm run build`
- Browser smoke checks for mission start, obstacle event, offline queue, and backend sync persistence.

Known caveat:
- Vite build warns about a large client chunk because Phaser and MQTT are bundled. This is expected for now.
- Browser console history in the in-app browser may still show older MQTT connection-closed errors from before the disconnect fallback fix. Fresh functional checks passed, but do not rely on old accumulated console logs.

## Files In Flight
No file is intentionally half-edited right now.

Likely next files to continue from:
- `apps/client/src/domain/SwarmCoordinator.ts`
- `apps/client/src/domain/DroneAgent.ts`
- `apps/client/src/domain/PathPlanner.ts`
- `apps/client/src/store/swarmStore.ts`
- `apps/client/src/services/mqttClient.ts`
- `apps/server/src/controllers/routes.ts`
- `README.md`

## Changed This Session
Dependencies:
- Added `easystarjs` to `apps/client/package.json`.
- Updated `package-lock.json`.

Shared:
- `packages/shared/src/index.ts`
  - Added optional `DroneState.path?: GridPoint[]`.

Client:
- Added `apps/client/src/domain/PathPlanner.ts`.
- Added `apps/client/src/domain/DroneAgent.ts`.
- Added `apps/client/src/domain/FailureDetector.ts`.
- Added `apps/client/src/domain/LeaderElection.ts`.
- Added `apps/client/src/domain/SwarmCoordinator.ts`.
- Added `apps/client/src/types/easystarjs.d.ts`.
- Updated `apps/client/src/domain/simulation.ts`.
  - Redistribution now excludes returning drones.
- Updated `apps/client/src/store/swarmStore.ts`.
  - Store now acts more like the Mobile Base Station ViewModel.
  - Simulation ticking/failure/redistribution moved into domain modules.
  - Added obstacle placement state/actions.
  - Added backend demo reset call.
  - Added MQTT session/sync batch UI state.
- Updated `apps/client/src/services/mqttClient.ts`.
  - Stable client id in `localStorage`.
  - `clean: false`.
  - Session status callbacks.
  - Sync batch callback.
  - Publish failures fall back to IndexedDB queue.
- Updated `apps/client/src/services/api.ts`.
  - Added telemetry, alerts, and demo reset helpers.
- Updated `apps/client/src/game/FarmScene.ts`.
  - Field click can place/toggle obstacles while placement mode is active.
  - Yellow map outline indicates placement mode.
- Updated `apps/client/src/ui/ControlPanel.tsx`.
  - Added `Place` control.
- Updated `apps/client/src/ui/MetricsPanel.tsx`.
  - Added MQTT session and sync batch metrics.
- Updated `apps/client/src/ui/ArchitecturePanel.tsx`.
  - Shows MQTT session and base cache count.
- Updated `apps/client/src/__tests__/simulation.test.ts`.
  - Added pathfinding, unreachable cell, timeout, and redistribution tests.

Server:
- Updated `apps/server/src/config/env.ts`.
  - DB file path now resolves from `import.meta.url`.
- Updated `apps/server/src/repositories/missionRepository.ts`.
  - Added `all()` and `clear()`.
- Updated `apps/server/src/repositories/eventRepository.ts`.
  - Added `clear()`.
- Updated `apps/server/src/controllers/routes.ts`.
  - Added missions/telemetry/alerts/sync-batches/demo-reset endpoints.
- Updated `apps/server/src/app.ts`.
  - Routes now receive repositories directly.
- Updated `apps/server/src/index.ts`.
  - Passes repositories into app creation.
- Updated `apps/server/src/__tests__/subscriber.test.ts`.
  - Added sync batch/clear coverage.
- Added `apps/server/src/__tests__/routes.test.ts`.
  - Tests REST read endpoints and demo reset.

Docs:
- Updated `README.md`.
  - Added endpoint list, obstacle placement demo step, reset behavior, and MQTT durability note.

## Failed Attempts / Notes
- Initial browser offline smoke test showed MQTT.js `Connection closed` console errors during forced outage. This happened because disconnecting the persistent-session client could still leave pending MQTT store processing. The client was adjusted so expected offline publish failures fall back to IndexedDB queue.
- A later in-app browser console query still displayed those old errors because the browser log history was accumulated from the earlier run. Backend sync persistence and UI behavior worked afterward.
- `npm run build` and `npm test` require escalation in this environment because Vite/Vitest need to spawn helper processes.
- There is no git repository in this workspace, so use file inspection rather than `git diff`.

## Next Step
Run a clean fresh browser smoke test after restarting the dev stack:

1. Stop any old dev processes if needed.
2. Run `npm run dev`.
3. Open `http://localhost:5173`.
4. Click `Reset`.
5. Run these flows:
   - `Start` -> verify `TRAJECTORY_CHANGE` and `HEARTBEAT_SIGNAL`.
   - `Place` -> click a map cell or click `Obstacle` -> verify `OBSTACLE_DETECTED`.
   - `Drone Failure` -> verify `DRONE_FAILURE`, `LEADER_ELECTED`, and `SECTOR_REDISTRIBUTION`.
   - `Network Outage` -> verify `LOCAL_CACHE_WRITE`, then `CLOUD_SYNC`/`SYNC_BATCH`.
6. Confirm browser console has no new errors during that fresh run.

If that is clean, the next productive improvement is UI polish and presentation reliability: make event filtering clearer by architecture layer, improve visual feedback for path rerouting, and optionally code-split Phaser/MQTT to remove the large bundle warning.
