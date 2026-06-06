# DaaS Swarm Mission Simulator

Local prototype for the DAAS agriculture architecture described in `context/architecture.md` and `context/sim.md`.

The app demonstrates:

- Cloud Backend: Express layered backend with mission and dashboard APIs.
- MQTT Communication: embedded Aedes broker with TCP/WebSocket endpoints, documented topics, QoS settings, and persistent client identity.
- Mobile Base Station: React MVVM-style ViewModel with IndexedDB offline cache and batch replay.
- Drone Swarm: simulated P2P/Event-Bus swarm modules with heartbeat, failure detection, leader election, obstacle-aware path planning, and task redistribution.

## Run

```bash
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

Backend:

```text
http://localhost:4000/api/health
http://localhost:4000/api/missions
http://localhost:4000/api/telemetry?limit=25
http://localhost:4000/api/alerts?limit=25
http://localhost:4000/api/sync-batches?limit=25
ws://localhost:4000/mqtt
mqtt://localhost:1883
```

## Verification Commands

```bash
npm run typecheck
npm test
npm run build
```

## Demo Script

1. Click `Normal Mission` to show Cloud mission creation, MQTT command delivery, Base Station MVVM reception, swarm sectoring, and telemetry persistence.
2. Click `Place`, then click a field cell to show obstacle placement; drones recompute paths around blocked cells.
3. Click `Drone Failure` to show heartbeat timeout, `DRONE_FAILURE`, highest-battery leader election, critical alert persistence, and sector redistribution.
4. Click `Network Outage` to disconnect the Base Station MQTT client, keep the mission running locally, queue telemetry in IndexedDB, then replay events in batches after reconnect.
5. Click `Full Stress Demo` to combine obstacle detection, outage, drone failure, sync replay, and mission completion.

The `Reset` button clears browser queue state and calls `POST /api/demo/reset` so the Cloud Backend dashboard is clean for the next run.

## MQTT Topics

```text
daas/swarm/telemetry
daas/swarm/images
daas/mission/commands
daas/alerts/critical
daas/swarm/events
daas/base/sync-status
```

## Project Structure

```text
apps/client   React + Phaser Mobile Base Station and simulator
apps/server   Express Cloud Backend + Aedes MQTT broker + SQLite persistence
packages/shared   Shared event, mission, drone, and topic contracts
```

The backend stores data in `apps/server/data/daas.sqlite`. Delete that directory before a presentation if you want a clean dashboard history.

MQTT durability note: the prototype uses a stable Base Station client id and `clean: false`, while IndexedDB remains the authoritative offline queue for field outages. The embedded Aedes broker is intentionally local and process-lifetime only; production broker persistence is out of scope for this demo.
