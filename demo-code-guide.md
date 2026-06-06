# Demo Code Guide

This guide lists the specific code parts to show during the demo for the architecture described in `final-report.md`.

The focus should be on architecture and simulation logic. Avoid spending demo time on visual styling, CSS, SVG assets, or generic React layout unless it helps explain a layer boundary.

Client-side folders now mirror the report's architecture layers:

- `apps/client/src/layers/drone-swarm/domain/` is Layer 1 P2P/Event-Bus Mesh simulation logic.
- `apps/client/src/layers/mobile-base-station/` is Layer 2 and is the only client area that uses MVVM.
- `apps/client/src/layers/communication/services/` is Layer 3 MQTT/offline communication infrastructure.
- `apps/client/src/layers/cloud-backend-demo/` is a client-side visualization of Layer 4 fleet/cloud behavior; the real Cloud Backend remains `apps/server/src`.

## 1. Shared Architecture Contracts

Show this first because it defines the vocabulary used by every layer.

**File:** `packages/shared/src/index.ts`

Important parts:

- `MQTT_TOPICS`
- `DaaSEvent`
- `ArchitectureLayer`
- `ArchitectureEvent`
- `DroneState`
- `CoverageCell`
- `HEARTBEAT_INTERVAL_MS`
- `HEARTBEAT_TIMEOUT_MS`
- `NetworkConditions`
- `CircuitState`

Why it matters:

- Matches the report's event catalogue and topic design.
- Shows the four architecture layers as code-level types: `Cloud`, `MQTT`, `MobileBase`, `DroneSwarm`, and `Drone`.
- Keeps client, server, and simulation code using the same contracts.

Report sections:

- `3.2 Inter-layer Communication`
- `3.3.3 Event Catalogue`
- `3.5.2 MQTT Topic Design`

## 2. Drone Swarm Layer: P2P + Event-Bus Mesh

### Event Bus Mesh

**File:** `apps/client/src/layers/drone-swarm/domain/EventBusMesh.ts`

Important parts:

- `EventBusMesh`
- `subscribe`
- `publish`
- `publishMany`

Why it matters:

- This is the lightweight simulation of the report's Event-Bus Mesh.
- It shows the Observer pattern: components subscribe to event types and react without direct coupling.

Report sections:

- `3.3.1 Chosen Pattern: P2P + Event-Bus Mesh`
- `5.1 Observer Pattern - Event-Bus Mesh`

### Swarm Runtime

**File:** `apps/client/src/layers/drone-swarm/domain/SwarmSimulationRuntime.ts`

Important parts:

- `createSwarmSimulationRuntime`
- `mesh.subscribe("*", ...)`
- `mesh.publishMany(result.routedEvents)`
- heartbeat timer using `HEARTBEAT_INTERVAL_MS`
- `markDroneFailed`

Why it matters:

- Shows the simulation runtime that advances the swarm and emits heartbeat/failure events.
- Demonstrates how the mesh is used instead of pushing events directly from UI components.

Report sections:

- `3.3 Layer 1 - Drone Swarm`
- `3.3.4 Fault Tolerance Flow`
- `4.1 Availability`

## 3. Drone Agent Logic

**File:** `apps/client/src/layers/drone-swarm/domain/DroneAgent.ts`

Important parts:

- `tickDroneAgent`
- low battery return check: `battery < 14`
- path selection through `PathPlanner`
- `TRAJECTORY_CHANGE`
- `SPRAY_DATA`
- `coverCell`

Why it matters:

- This is the per-drone autonomous behavior.
- It shows battery monitoring, movement, spraying, and event emission.
- The current behavior sprays the tile the drone physically enters, so drones do not skip transit tiles.

Report sections:

- `1.4 Main Functions`
- `3.3.2 Internal Architecture of a Drone Node`
- `4.3 Energy Efficiency`

## 4. Path Planning and Obstacle Avoidance

**File:** `apps/client/src/layers/drone-swarm/domain/PathPlanner.ts`

Important parts:

- `PathPlanner`
- `findPath`
- `findReachableTarget`
- `isBlocked`
- EasyStar A* setup

Why it matters:

- Demonstrates obstacle-aware A* routing.
- Shows the simulation implementation of autonomous path planning.

Report sections:

- `1.4 Autonomous Path Planning`
- `1.4 Obstacle Avoidance`
- `2.3 QA2 - Performance`

Related UI trigger:

- `apps/client/src/layers/mobile-base-station/viewmodel/swarmViewModel.ts`
  - `placeObstacleAt`
  - emits `OBSTACLE_DETECTED`

## 5. Sector Assignment and Redistribution

**File:** `apps/client/src/layers/drone-swarm/domain/simulation.ts`

Important parts:

- `createSectors`
- `assignSectorsToGrid`
- `electLeader`
- `redistributeCells`
- `coverageScore`
- `hasSafeCoverageReserve`

Why it matters:

- Shows field division into sectors.
- Shows that reassignment considers active drones, battery reserve, distance, and workload.
- Demonstrates coverage-aware redistribution after failure or low battery return.

Report sections:

- `1.4 Mission Definition and Launch`
- `1.4 Swarm Coordination and Task Redistribution`
- `3.3.2 Coverage-Aware Sector Coordination`
- `3.3.4 Fault Tolerance Flow`

## 6. Failure Detection and Leader Election

### Failure Detection

**File:** `apps/client/src/layers/drone-swarm/domain/FailureDetector.ts`

Important parts:

- `detectTimedOutFailures`

Why it matters:

- Implements heartbeat-timeout based failure detection.

Report sections:

- `2.2 QA1 - Availability`
- `3.3.4 Fault Tolerance Flow`

### Leader Election

**File:** `apps/client/src/layers/drone-swarm/domain/LeaderElection.ts`

Important parts:

- `electTemporaryLeader`
- `LEADER_ELECTED`

Why it matters:

- Shows temporary coordinator recovery after a drone failure.
- Uses highest-battery active drone as the leader, matching the report's stated fallback idea.

Report sections:

- `3.3.4 Fault Tolerance Flow`
- `4.1 Availability`

### Failure Handling and Redistribution

**File:** `apps/client/src/layers/drone-swarm/domain/SwarmCoordinator.ts`

Important parts:

- `emitHeartbeatsAndDetectFailures`
- `handleDetectedFailure`
- `redistributeDroneWork`
- `DRONE_FAILURE`
- `LEADER_ELECTED`
- `SECTOR_REDISTRIBUTION`
- `COVERAGE_UPDATE`
- `reconfigurationMs`

Why it matters:

- This is the main self-healing workflow.
- It connects detection, leader election, redistribution, and cloud-bound architecture events.

Report sections:

- `2.2 QA1 - Availability`
- `3.3.4 Fault Tolerance Flow`
- `4.1 Availability`

## 7. Mobile Base Station: MVVM

**File:** `apps/client/src/layers/mobile-base-station/viewmodel/swarmViewModel.ts`

Important parts:

- `useSwarmStore`
- `initialize`
- `receiveMissionCommand`
- `startMissionFromCloud`
- `toggleNetwork`
- `toggleNetworkDegradation`
- state fields such as `grid`, `drones`, `events`, `mqttConnected`, `cacheCount`, `syncStatus`, `networkConditions`

Why it matters:

- This is the ViewModel for Layer 2 only.
- It owns UI-observable state and delegates architecture work to the Mobile Base Station Model, Drone Swarm domain, and communication services.
- React and Phaser files under `layers/mobile-base-station/view/` are the View.
- Model-side adapters and orchestration live under `layers/mobile-base-station/model/`.

Report sections:

- `3.4 Layer 2 - Mobile Base Station`
- `3.4.1 Chosen Pattern: MVVM`
- `3.4.2 Structure of the MVVM Layers`

Do not focus on:

- CSS classes.
- React component layout.
- Phaser drawing details.

## 8. Mobile Base Station Model

These files are the Model side of Layer 2 MVVM. They keep architecture orchestration out of the View and ViewModel.

### Mission Orchestrator

**File:** `apps/client/src/layers/mobile-base-station/model/missionOrchestrator.ts`

Important parts:

- `prepareMissionStart`

Why it matters:

- Converts a cloud mission command into sectors, grid assignments, drone states, and a `MISSION_START` event.

Report sections:

- `3.8 Problem 3 - Mission Flow from Cloud to Swarm`

### Scenario Scripts

**File:** `apps/client/src/layers/mobile-base-station/model/scenarioScripts.ts`

Important parts:

- `runSwarmScenario`

Why it matters:

- Keeps demo scenario timing out of the ViewModel and UI.

Report sections:

- Supports demo scenarios for availability and offline behavior.

### Base Station Event Router

**File:** `apps/client/src/layers/mobile-base-station/model/BaseStationEventRouter.ts`

Important parts:

- `BaseStationEventRouter`
- `route`
- `routeMany`
- `CLEAR_NETWORK_CONDITIONS`
- `PACKET_DROPPED`

Why it matters:

- Simulates the Base Station adapter that forwards swarm events to MQTT.
- Adds configurable degraded-link behavior: latency, jitter, and packet loss.

Report sections:

- `3.2 Inter-layer Communication`
- `3.5.3 Offline Mode and Circuit Breaker Pattern`
- `4.1 Availability`

## 9. MQTT Communication Layer

### Browser/Base Station MQTT Client

**File:** `apps/client/src/layers/communication/services/mqttClient.ts`

Important parts:

- `BaseStationMqttClient`
- `connect`
- `disconnect`
- `publish`
- `flushQueue`
- `cacheMessage`
- `stableClientId`
- `clean: false`
- `setCircuitState`

Why it matters:

- Demonstrates MQTT publish/subscribe from the Mobile Base Station.
- This is Layer 3 communication infrastructure, not part of the ViewModel.
- Shows offline cache fallback.
- Shows simplified Circuit Breaker states: `closed`, `open`, and `half-open`.
- Shows batch replay after reconnection.

Report sections:

- `3.5 Layer 3 - Communication Layer (MQTT)`
- `3.5.1 Why MQTT Instead of REST`
- `3.5.3 Offline Mode and Circuit Breaker Pattern`
- `5.2 Mediator Pattern - MQTT Broker`

### Offline Queue

**File:** `apps/client/src/layers/communication/services/offlineQueue.ts`

Important parts:

- `enqueueMessage`
- `getQueuedMessages`
- `removeQueuedMessages`
- `queuedCount`

Why it matters:

- Browser simulation uses IndexedDB/Dexie for the Base Station local cache.
- This corresponds to the report's offline cache concept, even though the browser implementation uses IndexedDB instead of SQLite.

Report sections:

- `3.4.2 Structure of the MVVM Layers`
- `3.5.3 Offline Mode and Circuit Breaker Pattern`

## 10. Cloud Backend: Layered Architecture

The actual Cloud Backend is `apps/server/src`. The client folder `layers/cloud-backend-demo/` is only a local visualization of fleet/cloud behavior for the demo.

### Mission Service

**File:** `apps/server/src/services/missionService.ts`

Important parts:

- `MissionService`
- `createMission`
- publishes `MISSION_START` to `MQTT_TOPICS.MISSION_COMMANDS`

Why it matters:

- Shows cloud-to-swarm mission flow through MQTT.

Report sections:

- `3.6 Cloud Backend`
- `3.8 Problem 3 - Mission Flow from Cloud to Swarm`

### MQTT Subscriber

**File:** `apps/server/src/mqtt/mqttSubscriber.ts`

Important parts:

- `MqttSubscriber`
- subscribed topics
- `handleMessage`
- alert persistence
- sync batch persistence
- mission completion update

Why it matters:

- Shows the cloud backend receiving telemetry, alerts, image-topic events, and sync status through MQTT.

Report sections:

- `3.5.2 MQTT Topic Design`
- `3.6.3 Business Logic Layer`
- `5.2 Mediator Pattern - MQTT Broker`

### MQTT Broker

**File:** `apps/server/src/mqtt/broker.ts`

Important parts:

- `attachBroker`
- Aedes broker
- WebSocket MQTT endpoint
- TCP MQTT endpoint

Why it matters:

- This is the local MQTT mediator used by the demo.

Report sections:

- `3.5 Layer 3 - Communication Layer (MQTT)`
- `5.2 Mediator Pattern - MQTT Broker`

### Routes, Services, Repositories

Files:

- `apps/server/src/controllers/routes.ts`
- `apps/server/src/services/dashboardService.ts`
- `apps/server/src/repositories/missionRepository.ts`
- `apps/server/src/repositories/eventRepository.ts`
- `apps/server/src/db/database.ts`

Why it matters:

- Demonstrates the report's layered cloud backend:
  - routes/controllers as presentation/API layer
  - services as business layer
  - repositories/database as data layer

Report sections:

- `3.6.1 Chosen Pattern: Layered Architecture`
- `3.6.2 Presentation Layer`
- `3.6.3 Business Logic Layer`
- `3.6.4 Data Layer`

## 11. Demo UI Files to Mention Briefly

These are not the architecture logic, but they help connect code to what appears on screen.

### Architecture Activity Panel

**File:** `apps/client/src/app/demo-view/ArchitecturePanel.tsx`

Show only:

- event descriptions for `DRONE_FAILURE`
- `LEADER_ELECTED`
- `SECTOR_REDISTRIBUTION`
- `NETWORK_DEGRADED`
- `PACKET_DROPPED`
- `CLOUD_SYNC`

Why it matters:

- Makes architecture events visible during the demo.
- This is app-level demo UI, not part of the Mobile Base Station MVVM View.

### Metrics Panel

**File:** `apps/client/src/layers/mobile-base-station/view/MetricsPanel.tsx`

Show only:

- mission progress
- MQTT state
- circuit state
- degraded link state
- local cache count

Why it matters:

- Shows the runtime state of the architecture.

### Control Panel

**File:** `apps/client/src/layers/mobile-base-station/view/ControlPanel.tsx`

Show only:

- `Start`
- `Go Offline`
- `Degrade Link`
- `Obstacle`

Why it matters:

- These are Mobile Base Station operator-facing controls.

### Demo Scenario Panel

**File:** `apps/client/src/app/demo-view/DemoScenarioPanel.tsx`

Show only:

- drone failure injection buttons
- scenario buttons

Why it matters:

- This is demo harness UI, kept outside the Mobile Base Station MVVM View so the station layer only contains station-facing UI.

## 12. Tests to Show if Asked

**File:** `apps/client/src/__tests__/simulation.test.ts`

Important tests:

- sector creation
- base footprint blocking
- leader election
- redistribution excluding failed/returning drones
- reserve-aware redistribution
- A* routing around obstacles
- spraying transit cells
- heartbeat timeout detection
- Event-Bus Mesh observer behavior

Why it matters:

- Demonstrates that the architecture logic is tested independently from UI/game rendering.

Other test files:

- `apps/server/src/__tests__/subscriber.test.ts`
- `apps/server/src/__tests__/routes.test.ts`
- `apps/client/src/__tests__/fleetScenario.test.ts`

## 13. Suggested Demo Order

1. Open `packages/shared/src/index.ts` and show events, topics, layers, timing constants.
2. Open `apps/client/src/layers/drone-swarm/domain/EventBusMesh.ts` and explain Observer/Event-Bus Mesh.
3. Open `apps/client/src/layers/drone-swarm/domain/SwarmSimulationRuntime.ts` and show heartbeat and mesh publishing.
4. Open `apps/client/src/layers/drone-swarm/domain/DroneAgent.ts` and show movement, spraying, battery return.
5. Open `apps/client/src/layers/drone-swarm/domain/PathPlanner.ts` and show A* obstacle avoidance.
6. Open `apps/client/src/layers/drone-swarm/domain/SwarmCoordinator.ts`, `FailureDetector.ts`, and `LeaderElection.ts` for self-healing.
7. Open `apps/client/src/layers/mobile-base-station/model/BaseStationEventRouter.ts` and show degraded network simulation.
8. Open `apps/client/src/layers/communication/services/mqttClient.ts` and show MQTT, offline cache, circuit state, batch replay.
9. Open `apps/server/src/services/missionService.ts`, `mqttSubscriber.ts`, and `broker.ts` for Cloud/MQTT.
10. Open `apps/server/src/controllers/routes.ts` and repositories to show layered backend.
11. End with `apps/client/src/__tests__/simulation.test.ts` to show logic is testable outside presentation.

## 14. What Not to Claim

Do not claim the prototype implements these as real production systems:

- real drone hardware control
- real GPS/IMU integration
- real AI crop-health analysis
- real image/object storage pipeline
- real GPU offloading
- real DVFS
- real hard real-time 50 ms motor control
- real distributed drone processes

Correct phrasing:

- "The prototype simulates this architecture behavior."
- "This file demonstrates the architectural tactic in a local simulation."
- "The complex hardware/AI parts are represented by events and state transitions, not implemented as production subsystems."
