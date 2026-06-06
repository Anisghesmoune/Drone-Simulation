# DaaS Swarm Mission Simulator Implementation Plan

## Summary

Build the simulator from scratch as a full local prototype with a real frontend, real Node backend, and real MQTT message flow. The drones remain simulated because there is no hardware, but the Cloud Backend, MQTT broker, Mobile Base Station offline queue, and topic-based communication will be implemented close to the documented architecture.

The final demo will still run locally, but it will not be only an in-browser mock. The system will use an actual MQTT broker library, actual MQTT clients, backend REST APIs, persistence, and layered backend structure.

## Core Stack And Architecture

Use a small monorepo:

```text
apps/
  client/   React + TypeScript + Phaser simulator
  server/   Node + Express cloud backend + MQTT subscriber + MQTT broker
packages/
  shared/   shared event types, mission types, topic constants
```

Frontend:

- Vite + React + TypeScript
- Phaser for 2D farm simulation
- Zustand as the Mobile Base Station `SwarmViewModel`
- MQTT.js browser client over WebSocket
- Dexie / IndexedDB for Base Station offline cache
- Tailwind CSS + Lucide React

Backend:

- Node.js + Express
- Aedes as the local MQTT broker
- MQTT.js backend subscriber
- SQLite for missions, telemetry, alerts, and sync records
- Layered structure: controllers, services, repositories, MQTT adapters

MQTT topics from the docs:

```text
daas/swarm/telemetry
daas/swarm/images
daas/mission/commands
daas/alerts/critical
```

Additional demo topics:

```text
daas/swarm/events
daas/base/sync-status
```

Core event shape stays shared between client and server:

```ts
type ArchitectureEvent = {
  id: string;
  type: DaaSEvent;
  timestamp: number;
  source: "Cloud" | "MQTT" | "MobileBase" | "DroneSwarm" | "Drone";
  target?: string;
  priority: "normal" | "critical" | "maximum";
  payload: Record<string, unknown>;
};
```

## Implementation Phases

### Phase 0 — Project Bootstrap

Create the monorepo, install frontend/backend/shared dependencies, configure TypeScript, Tailwind, Vitest, and dev scripts.

Definition of Done:

- `npm run dev` starts client, server, MQTT broker, and backend subscriber.
- Client can reach backend health endpoint.
- Server starts an MQTT broker on TCP and WebSocket ports.
- Shared package exports event/topic/type definitions.
- `npm run typecheck` and `npm run build` pass.

### Phase 1 — Backend And MQTT Foundation

Build the real communication backbone before simulation logic.

Deliver:

- Express backend with health, mission, telemetry, alert, and dashboard endpoints.
- Aedes MQTT broker hosted by the server.
- Backend MQTT subscriber connected to the broker.
- SQLite schema for missions, telemetry events, alerts, and sync batches.
- Topic constants matching the architecture docs.
- Basic publish/subscribe smoke test.

Definition of Done:

- Publishing to `daas/swarm/telemetry` inserts telemetry into SQLite.
- Publishing to `daas/alerts/critical` inserts alert records exactly once by event id.
- Backend exposes latest telemetry and alerts through REST.
- MQTT broker logs client connect/disconnect events.
- Tests verify topic routing and repository writes.

### Phase 2 — Client Shell And Static Simulator Surface

Implement the frontend layout and static Phaser scene.

Deliver:

- 40 × 25 farm grid.
- Base station marker.
- Four drones labeled `D1`–`D4`.
- Panels for Drone List, Architecture Activity, Event Log, Cloud Backend, MQTT Broker, Local Cache, and Mission Controls.
- Client connects to backend REST and MQTT WebSocket.

Definition of Done:

- Farm grid renders.
- Four drones and base station are visible.
- Client shows MQTT connection status.
- Cloud panel can load backend dashboard data.
- Reset restores initial UI state.

### Phase 3 — Mission Planning Flow: Cloud → MQTT → Base → Swarm

Implement the documented mission command path.

Deliver:

- Backend REST endpoint creates a mission.
- Backend publishes mission command on `daas/mission/commands`.
- Client Mobile Base Station subscribes to mission commands over MQTT.
- Base Station forwards `MISSION_START` into the local event bus / simulated swarm mesh.
- Field is divided into sectors and assigned to drones.

Definition of Done:

- Clicking Start Mission creates a backend mission, not just local state.
- Mission command travels through MQTT before drones start.
- Event Log shows Cloud, MQTT, Mobile Base, and Swarm steps.
- Backend stores mission status.
- Tests verify mission command publishing and client command handling.

### Phase 4 — Coverage Simulation And Telemetry Publishing

Implement drone movement, coverage, and real telemetry publication.

Deliver:

- Drones move through lawnmower paths in assigned sectors.
- Covered cells turn green.
- Drones emit heartbeat, battery, trajectory, and spray/coverage events.
- Mobile Base publishes telemetry to `daas/swarm/telemetry`.
- Backend stores telemetry and exposes mission progress.

Definition of Done:

- Mission progress increases locally and in backend dashboard.
- Telemetry reaches backend through MQTT.
- Cloud panel updates from backend data, not direct local state.
- Drones stop when their assigned sector is complete.
- Tests verify sector coverage and telemetry payload validation.

### Phase 5 — Drone Failure, Heartbeat, Leader Election

Implement the P2P/Event-Bus Mesh fault-tolerance behavior.

Deliver:

- Drones emit `HEARTBEAT_SIGNAL` every 500 ms.
- Failure detector marks a drone failed after 1500 ms without heartbeat for demo visibility.
- User can fail any active drone.
- Swarm emits `DRONE_FAILURE`.
- Highest-battery active drone becomes temporary leader and emits `LEADER_ELECTED`.
- Critical failure alerts publish to `daas/alerts/critical` with QoS-style idempotency by event id.

Definition of Done:

- Failure is detected through heartbeat timeout.
- Failed drone stops moving and stops heartbeat.
- Leader is visibly marked.
- Backend stores the critical alert.
- Event Log shows heartbeat timeout, failure, election, and backend alert receipt.
- Tests verify timeout, leader election, and idempotent alert persistence.

### Phase 6 — Sector Redistribution

Implement dynamic task reallocation after failure.

Deliver:

- Remaining uncovered cells from failed drone are collected.
- Active drones receive reassigned cells using nearest-distance assignment.
- `SECTOR_REDISTRIBUTION` event summarizes reassigned counts.
- Backend receives redistribution telemetry through MQTT.
- Mission continues without restarting.

Definition of Done:

- Failing any drone redistributes its remaining work.
- Failed drones receive no new cells.
- Mission can complete with one failed drone.
- Backend records the redistribution event.
- Tests verify redistribution preserves all uncovered non-obstacle cells.

### Phase 7 — Realistic Offline Base Station Queue And Sync

Implement the offline-first edge behavior close to the real architecture.

Deliver:

- Cloud/MQTT connection toggle simulates rural network loss by disconnecting MQTT client.
- Base Station keeps mission running while disconnected.
- Outgoing telemetry/alerts are written to IndexedDB with timestamps and topic metadata.
- When connection returns, Base Station replays cached messages chronologically to MQTT.
- Replay uses circuit-breaker batching.
- Backend stores sync batch records.

Definition of Done:

- Disconnecting MQTT stops backend/cloud updates.
- Drones continue locally.
- Cache count increases while offline.
- Reconnect replays queued messages in order.
- Batch sync is visible in UI.
- Cache returns to zero after successful publish acknowledgements.
- Backend catches up from replayed MQTT messages.
- Tests verify offline queue order and batch replay.

### Phase 8 — Obstacles, Battery, Alerts, Return-To-Base

Add the simulator behaviors that make the architecture demo stronger.

Deliver:

- Manual obstacle placement.
- `OBSTACLE_DETECTED` event.
- Drones skip or reroute around blocked cells.
- Battery decreases during movement.
- Low battery triggers critical alert and return-to-base.
- Remaining work from returning drones is redistributed.
- Backend receives all critical alerts through MQTT.

Definition of Done:

- Obstacles block coverage cells.
- Drone behavior visibly changes around obstacles.
- Low battery creates local and backend alert.
- Return-to-base does not lose remaining work.
- Mission score reflects coverage, failures, battery use, and sync recovery.
- Tests verify obstacle exclusion and low-battery reassignment.

### Phase 9 — Demo Scenarios And Presentation Mode

Implement deterministic scenario buttons.

Deliver scenarios:

- Normal Mission
- Drone Failure
- Network Outage
- Full Stress Demo
- Reset Demo

Definition of Done:

- Normal Mission shows REST mission creation, MQTT command delivery, swarm execution, and backend telemetry.
- Drone Failure shows heartbeat timeout, leader election, critical MQTT alert, and redistribution.
- Network Outage shows IndexedDB queue and MQTT replay after reconnection.
- Full Stress Demo combines obstacle, outage, drone failure, replay sync, and mission completion.
- Reset clears client state, local queue, and creates a clean demo run.

### Phase 10 — Verification, Polish, Packaging

Finalize reliability.

Deliver:

- README with setup, commands, architecture mapping, MQTT topics, and demo script.
- Seeded demo mode for predictable presentation behavior.
- Clear backend/cloud/MQTT/base/swarm visual separation.
- Build and test scripts.

Definition of Done:

- `npm run typecheck` passes.
- `npm test` passes.
- `npm run build` passes.
- Full demo works locally without external services.
- Backend database can be reset for a clean presentation.
- No console-breaking errors during all scripted scenarios.

## Test Plan

Automated tests:

- Backend topic routing.
- Mission creation and MQTT command publication.
- Telemetry persistence.
- Critical alert idempotency.
- Sector generation and assignment.
- Heartbeat timeout detection.
- Leader election by highest battery.
- Redistribution excluding failed/returning drones.
- IndexedDB offline queue ordering.
- Batch replay behavior.
- Cloud dashboard data aggregation.

Manual acceptance:

- Start mission from Cloud and verify drones only start after MQTT command.
- Fail `D2` and verify timeout, alert publish, leader election, redistribution, and backend persistence.
- Disconnect MQTT and verify local mission continues while backend stops receiving data.
- Reconnect and verify queued events sync chronologically in batches.
- Run Full Stress Demo from reset to mission completion.

## Assumptions

- Real drones, real GPS, auth, production deployment, and external cloud infrastructure remain out of scope.
- MQTT is implemented locally with Aedes and MQTT.js, so the structure is real even though it runs on one machine.
- SQLite represents the Cloud Backend data layer from the architecture docs.
- The Mobile Base Station offline cache uses IndexedDB because the base station is represented by the browser client.
- The architecture docs in `context/architecture.md`, `context/system.md`, and `context/sim.md` remain the source of truth.
