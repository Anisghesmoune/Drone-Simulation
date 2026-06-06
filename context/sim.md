# 2-Week Plan: DaaS Swarm Simulator Prototype

Below is a practical 2-week plan for a **gamified 2D DaaS Swarm Simulator** that still clearly demonstrates the architecture. The goal is not to build a real drone system. The goal is to make the architecture **visible, interactive, and defensible** during the final presentation/demo, which is exactly what L7 asks for: architecture presentation plus prototype demonstration.

---

# 1. Prototype concept

Build a web app called:

## **DaaS Swarm Mission Simulator**

It is a 2D top-down farm map where drones behave like game agents.

The user can:
* Start a mission.
* Watch drones divide the field into sectors.
* See drones move, spray, scan, and cover the field.
* Trigger drone failure.
* Watch the swarm detect failure through heartbeat timeout.
* Watch sectors get reassigned automatically.
* Toggle internet connection off/on.
* See events cached locally while offline.
* See cached events synchronized to the cloud when online again.
* View event logs and architecture-layer activity.

This maps directly to your project architecture: **Cloud Backend**, **Communication/MQTT**, **Mobile Base Station**, and **Drone Swarm**. It also matches your L2 functional scope: mission planning, on-site deployment, autonomous swarm coordination, dynamic task reallocation, and synchronization after connectivity returns.

---

# 2. What you should build, visually

The final app should have one main screen divided into panels.

```text
┌───────────────────────────────────────────────────────────────┐
│ Top Bar: Mission Status | Cloud Online/Offline | Score/Progress │
├───────────────────────────────────┬───────────────────────────┤
│                                   │ Drone Panel                │
│        2D Farm Map                 │ - Drone 1 battery/status   │
│                                   │ - Drone 2 battery/status   │
│  [Base Station]                   │ - Drone 3 battery/status   │
│                                   │ - Drone 4 battery/status   │
│  D1 → moving                      ├───────────────────────────┤
│  D2 → moving / failed             │ Architecture Panel         │
│  D3 → moving                      │ Cloud / MQTT / Base / Mesh │
│  D4 → moving                      ├───────────────────────────┤
│                                   │ Event Log                  │
│  Green cells = covered             │ HEARTBEAT_SIGNAL           │
│  Red cell = obstacle               │ DRONE_FAILURE              │
│                                   │ SECTOR_REDISTRIBUTION      │
└───────────────────────────────────┴───────────────────────────┘
```

The professor should immediately understand:
> “This is not just animation. Every visible action corresponds to an architectural event.”

---

# 3. Recommended tech stack

## Best stack for speed and quality

Use this:

**Frontend:**
* React + TypeScript + Vite
* Phaser.js for the 2D simulation/game map
* Zustand for global state / ViewModel
* Tailwind CSS for UI
* Lucide React for icons
* Recharts for simple charts if needed

**Simulation:**
* Browser-based event bus using `mitt` or `nanoevents`
* Custom `DroneAgent` classes
* Custom `MissionController`
* Custom `SwarmCoordinator`

**Offline storage:**
* Dexie.js / IndexedDB for browser-local cache

**Optional backend:**
* Node.js + Express
* Socket.IO for real-time communication
* Aedes or Mosquitto for MQTT-like demo
* SQLite if you want to show a real local cache

My recommendation: **do not start with a backend**. Build a strong browser-only simulation first. Add a backend only if you finish early.

Why? Your architecture is already complex. A polished visual simulation will be more impressive than a half-working distributed app.

---

# 4. Final architecture of the prototype

Even if everything runs in the browser, structure the code as if it represents the real architecture.

```text
src/
├─ app/
│  ├─ App.tsx
│  ├─ layout/
│  └─ pages/
│
├─ game/
│  ├─ PhaserGame.tsx
│  ├─ scenes/
│  │  └─ FarmScene.ts
│  ├─ sprites/
│  │  ├─ DroneSprite.ts
│  │  └─ BaseStationSprite.ts
│  └─ rendering/
│     └─ CoverageRenderer.ts
│
├─ domain/
│  ├─ drone/
│  │  ├─ DroneAgent.ts
│  │  ├─ DroneState.ts
│  │  └─ BatteryModel.ts
│  ├─ mission/
│  │  ├─ Mission.ts
│  │  ├─ Sector.ts
│  │  └─ CoverageGrid.ts
│  └─ swarm/
│     ├─ SwarmCoordinator.ts
│     ├─ FailureDetector.ts
│     └─ LeaderElection.ts
│
├─ architecture/
│  ├─ eventBus.ts
│  ├─ eventTypes.ts
│  ├─ mqttSimulator.ts
│  ├─ cloudBackendSimulator.ts
│  ├─ mobileBaseStation.ts
│  └─ localCache.ts
│
├─ viewmodel/
│  └─ useSwarmViewModel.ts
│
├─ ui/
│  ├─ ControlPanel.tsx
│  ├─ DronePanel.tsx
│  ├─ EventLog.tsx
│  ├─ ArchitecturePanel.tsx
│  └─ MissionMetrics.tsx
│
└─ data/
   └─ demoScenarios.ts
```

This structure helps you explain the architecture during the demo. The architecture document says the Mobile Base Station uses MVVM with Map View, Drone List, Alert Panel, a `SwarmViewModel`, local cache, and event adapter. Your code should mirror that.

---

# 5. Main simulation mechanics

## 5.1 Farm map

Represent the field as a grid.

Example:
```ts
type Cell = {
  x: number;
  y: number;
  status: "empty" | "assigned" | "covered" | "obstacle";
  assignedDroneId?: string;
};
```

Use a grid like: `40 columns × 25 rows`.

Each cell can be:
* Brown/empty: not covered.
* Light green: assigned.
* Green: covered.
* Red: obstacle.
* Blue: base station.
* Drone icon: active drone.

Do not overcomplicate with real GPS. For the demo, grid coordinates are enough.

---

## 5.2 Drone model

Each drone should have:
```ts
type Drone = {
  id: string;
  x: number;
  y: number;
  battery: number;
  status: "idle" | "moving" | "spraying" | "returning" | "failed";
  assignedSectorId?: string;
  targetCell?: Cell;
  lastHeartbeatAt: number;
  path: Cell[];
};
```

Each drone updates every game tick:
```text
Every 100 ms:
- Move toward next cell.
- Reduce battery.
- Mark cell as covered.
- Publish telemetry event.
- Publish heartbeat every 500 ms.
```

This directly demonstrates the swarm event catalog from your architecture: `HEARTBEAT_SIGNAL`, `DRONE_FAILURE`, `TRAJECTORY_CHANGE`, `SECTOR_COMPLETED`, `BATTERY_STATUS`, and `SPRAY_DATA`.

---

## 5.3 Mission planning

The “mission planning” does not need to be complex.

For version 1:
1. User clicks **Start Mission**.
2. System generates a rectangular farm.
3. Farm is divided into sectors.
4. Each drone receives one sector.

Example with 4 drones:
```text
┌────────────┬────────────┐
│ Drone 1    │ Drone 2    │
│ Sector A   │ Sector B   │
├────────────┼────────────┤
│ Drone 3    │ Drone 4    │
│ Sector C   │ Sector D   │
└────────────┴────────────┘
```

This is enough to demonstrate autonomous swarm coordination.

---

## 5.4 Pathfinding

Use an existing library to save time.

Recommended:
```bash
npm install easystarjs
```

Use `EasyStar.js` for grid pathfinding. It is simple and good enough.

Implementation guideline:
* Obstacles are blocked cells.
* Drone computes path to next uncovered cell.
* If obstacle appears, recompute path.
* If no reachable cell remains, mark sector complete.

Do not implement A* manually unless someone in your group enjoys it. Use the library.

---

## 5.5 Failure detection

This is the most important demo feature.

Your architecture says a drone failure is detected when a drone stops sending heartbeat, then `DRONE_FAILURE` is published, then a temporary leader is elected, then sector redistribution happens.

Implement exactly that.

### Logic
Each drone sends:
```ts
eventBus.emit("HEARTBEAT_SIGNAL", {
  droneId: "D2",
  timestamp: Date.now(),
  battery: 72,
  position: { x: 12, y: 8 }
});
```

The base station or swarm coordinator checks:
```ts
if (Date.now() - drone.lastHeartbeatAt > HEARTBEAT_TIMEOUT) {
  publishDroneFailure(drone.id);
}
```

For demo, use:
* `HEARTBEAT_INTERVAL = 500 ms`
* `HEARTBEAT_TIMEOUT = 1500 ms`

The real architecture mentions 500 ms heartbeat timeout, but for a visual demo, 1500 ms is easier for humans to see. In your presentation, say:
> “We slowed down the timing for visualization, but the architectural behavior is the same.”

---

## 5.6 Leader election

Keep it simple.

When a drone fails:
1. Get all active drones.
2. Select the drone with the highest battery.
3. Mark it as temporary leader.
4. Show crown/star icon above it.
5. Publish `LEADER_ELECTED`.
6. Reassign failed drone’s remaining cells.

Pseudo-code:
```ts
function electLeader(activeDrones: Drone[]) {
  return activeDrones.sort((a, b) => b.battery - a.battery)[0];
}
```

This matches your architecture, where the temporary leader can be selected based on highest battery, with Bully/Raft mentioned as recommended patterns.

---

## 5.7 Sector redistribution

When Drone 2 fails:
```text
Drone 2 sector remaining cells:
- Split remaining cells between active drones.
- Assign nearest chunks to Drone 1, Drone 3, Drone 4.
```

Simple redistribution strategy:
```ts
for each remaining cell:
  assign it to the active drone with the shortest distance to that cell
```

This is easy and visually convincing.

Publish:
```ts
eventBus.emit("SECTOR_REDISTRIBUTION", {
  failedDroneId: "D2",
  leaderId: "D3",
  reassignedCells: {
    D1: 24,
    D3: 18,
    D4: 21
  }
});
```
In the UI, show the failed sector changing colors to the new owners.

---

# 6. Event-driven architecture implementation

Everything should pass through events. This is how you make the architecture visible.

Install:
```bash
npm install mitt
```

Create event types:
```ts
type DaaSEvent =
  | "MISSION_CREATED"
  | "MISSION_START"
  | "HEARTBEAT_SIGNAL"
  | "BATTERY_STATUS"
  | "SPRAY_DATA"
  | "OBSTACLE_DETECTED"
  | "COLLISION_ALERT"
  | "DRONE_FAILURE"
  | "LEADER_ELECTED"
  | "SECTOR_REDISTRIBUTION"
  | "NETWORK_OFFLINE"
  | "NETWORK_ONLINE"
  | "LOCAL_CACHE_WRITE"
  | "MQTT_PUBLISH"
  | "CLOUD_SYNC";
```

Each event should have:
```ts
type ArchitectureEvent = {
  id: string;
  type: DaaSEvent;
  timestamp: number;
  source: "Cloud" | "MobileBase" | "DroneSwarm" | "Drone" | "MQTT";
  target?: string;
  payload: any;
  priority: "normal" | "critical" | "maximum";
};
```

Then the Event Log panel becomes your proof that the system is event-driven.

---

# 7. Offline/MQTT simulation

Your architecture says MQTT is chosen because rural networks are intermittent, and the base station stores events locally when offline, then replays them chronologically when the network returns.

You can simulate this without real MQTT.

## Network state
```ts
type NetworkState = {
  isOnline: boolean;
  cachedEvents: ArchitectureEvent[];
  syncedEvents: ArchitectureEvent[];
};
```

When online: `Base Station → MQTT Simulator → Cloud Backend`

When offline: `Base Station → Local Cache`

When online again: `Local Cache → batch sync → MQTT Simulator → Cloud Backend`

Demo behavior:
* Toggle internet OFF.
* Events keep appearing in local log.
* Cloud panel stops updating.
* Cache counter increases.
* Toggle internet ON.
* Cached events are replayed in batches.
* Cloud panel catches up.

For the circuit breaker, implement batch sending:
```ts
const BATCH_SIZE = 10;
const BATCH_DELAY = 500;
```

The architecture document recommends progressive batches to avoid flooding the backend after a long disconnection.
For your demo, say:
> “In production, the batch size would be 100 as described in the architecture. In the prototype, we use 10 so the audience can see the sync happen.”

---

# 8. Gamification layer

The gamification should support the architecture, not distract from it.

Add:

## Mission score
```text
Score = coverage percentage × 100
        - collision penalties
        - failed drone penalty
        - battery waste penalty
```

## Mission objectives
Example:
* Objective 1: Cover 90% of the field.
* Objective 2: Recover from one drone failure.
* Objective 3: Sync all offline events.
* Objective 4: Avoid collisions.

## Visual feedback
* Green progress bar for mission coverage.
* Red warning animation for drone failure.
* Blue pulse around active drones for heartbeat.
* Yellow icon for low battery.
* Crown icon for elected leader.
* Cloud icon gray when offline.
* Cache counter increasing while offline.
* “Mission Complete” screen at the end.

This makes the demo feel like a game while still showing architecture.

---

# 9. Phased 2-week development plan

Assuming 4 people, split work like this:
* **Member 1:** Phaser map/game simulation
* **Member 2:** Drone logic/swarm coordination
* **Member 3:** React UI/dashboard/ViewModel
* **Member 4:** Event bus/offline cache/demo script/documentation

---

## Phase 0 — Setup and scope freeze
**Duration:** Half day

### Tasks
* Create GitHub repo.
* Create Vite React TypeScript project.
* Install core dependencies.
* Agree on final demo scenario.
* Freeze scope: no 3D, no real GPS, no real drone physics.

### Dependencies
```bash
npm create vite@latest daas-simulator -- --template react-ts
cd daas-simulator

npm install phaser zustand mitt dexie lucide-react
npm install -D tailwindcss postcss autoprefixer
```

Optional UI:
```bash
npm install recharts clsx
```

### Definition of Done
* Project runs locally.
* Everyone can run `npm install` and `npm run dev`.
* Basic empty layout appears.
* GitHub branches/workflow agreed.

---

## Phase 1 — Static 2D farm map
**Duration:** 1 day

### Goal
Show a 2D grid map with farm cells, base station, and drone sprites.

### Tasks
* Create Phaser scene.
* Render grid field.
* Add base station.
* Add 4 drone sprites.
* Add simple camera/zoom if needed.
* Add dummy movement for one drone.

### Implementation guidelines
Use simple shapes first:
* Rectangle cells.
* Circle drones.
* Square base station.
Do not waste time finding perfect assets early.

### Definition of Done
* The map renders.
* Four drones are visible.
* Drones have labels: D1, D2, D3, D4.
* At least one drone can move across the map.
* React app can display the Phaser canvas.

---

## Phase 2 — Mission grid and coverage
**Duration:** 1.5 days

### Goal
Drones cover the field and progress is visible.

### Tasks
* Generate coverage grid.
* Divide field into sectors.
* Assign one sector per drone.
* Move each drone through cells.
* Mark cells as covered.
* Calculate mission progress.

### Implementation guidelines
For first version, use a simple “lawnmower path”:
```text
Row 1: left → right
Row 2: right → left
Row 3: left → right
...
```
This looks realistic for agricultural spraying and is easier than full pathfinding.

### Definition of Done
* Clicking **Start Mission** starts drone movement.
* Drones cover assigned sectors.
* Covered cells turn green.
* Mission progress percentage increases.
* Drones stop when their sector is complete.

---

## Phase 3 — Event bus and event log
**Duration:** 1 day

### Goal
Every important action publishes an architecture event.

### Tasks
* Create central event bus.
* Define event types.
* Emit mission, telemetry, battery, heartbeat, and coverage events.
* Build Event Log panel.
* Add event filters by layer: Cloud, MQTT, Base, Swarm, Drone.

### Implementation guidelines
Do not just update UI directly. Always emit an event first.

Bad: `setDroneFailed("D2");`

Good:
```ts
eventBus.emit("DRONE_FAILURE", {
  source: "DroneSwarm",
  payload: { droneId: "D2" }
});
```

### Definition of Done
* Event Log shows live events.
* Events include timestamp, source layer, event type, and payload summary.
* The architecture panel visibly reacts to events.
* You can explain the flow from Cloud → Base → Swarm using the log.

---

## Phase 4 — Drone failure and swarm redistribution
**Duration:** 2 days

### Goal
This is the main “wow” feature.

### Tasks
* Implement heartbeat emission.
* Implement heartbeat monitoring.
* Add **Fail Drone** button.
* Stop selected drone from sending heartbeat.
* Detect failure after timeout.
* Elect temporary leader.
* Reassign failed sector.
* Continue mission.

### Implementation guidelines
Add controls: `[Fail D1] [Fail D2] [Fail D3] [Fail D4]`

Add visual states:
* Failed drone turns red/gray.
* Leader drone gets crown icon.
* Reassigned cells change owner color.
* Event log shows `DRONE_FAILURE`, `LEADER_ELECTED`, `SECTOR_REDISTRIBUTION`.

### Definition of Done
* User can fail any active drone.
* Failure is not instant; it is detected through heartbeat timeout.
* System elects a leader.
* Remaining cells from failed drone are reassigned.
* Mission continues without restarting.
* Demo can show “fault tolerance” clearly.

---

## Phase 5 — Offline mode, cache, and cloud sync
**Duration:** 2 days

### Goal
Show the Mobile Base Station working when cloud connection is lost.

### Tasks
* Add cloud online/offline toggle.
* Add local cache using Dexie.js or simple in-memory cache first.
* When offline, store events locally.
* When online, replay cached events in batches.
* Add cloud dashboard panel.
* Add sync progress animation.

### Implementation guidelines
Panels:
```text
Mobile Base Station:
- Received events: 142
- Cached events: 38
- Sync status: Offline / Syncing / Synced

Cloud Backend:
- Last synced event
- Synced telemetry count
- Mission report status
```

### Definition of Done
* Toggle OFF stops cloud updates.
* Drone mission continues while offline.
* Events are cached locally.
* Toggle ON starts batch sync.
* Cache count goes back to zero.
* Event log shows `LOCAL_CACHE_WRITE`, `MQTT_PUBLISH`, and `CLOUD_SYNC`.

---

## Phase 6 — Obstacles, battery, and game polish
**Duration:** 2 days

### Goal
Make it feel like a simulator/game.

### Tasks
* Add random or manual obstacles.
* Add low battery behavior.
* Add return-to-base behavior.
* Add mission score.
* Add alerts.
* Add visual effects.

### Implementation guidelines
Keep obstacle behavior simple:
* Obstacle appears.
* Nearby drone publishes `OBSTACLE_DETECTED`.
* Drone recomputes path or skips cell.
* Event log records obstacle event.

Battery:
```text
Battery decreases while moving.
If battery < 20%, drone returns to base.
Remaining cells are reassigned.
```

### Definition of Done
* Obstacles can appear on the map.
* Drone reacts visibly.
* Battery levels decrease.
* Low battery creates alert.
* Mission has score/progress.
* Final “Mission Complete” modal appears.

---

## Phase 7 — Architecture overlay and presentation mode
**Duration:** 1 day

### Goal
Make the demo understandable to the professor.

### Tasks
* Add an architecture flow panel.
* Highlight active layer when events happen.
* Add “demo scenario” buttons.
* Add labels explaining architectural patterns.

Example buttons:
* `[Scenario 1: Normal Mission]`
* `[Scenario 2: Drone Failure]`
* `[Scenario 3: Network Outage]`
* `[Scenario 4: Full Stress Demo]`

Architecture panel:
```text
Cloud Backend       Layered Architecture
        ↓ MQTT
Mobile Base Station MVVM
        ↓ Event Bus Adapter
Drone Swarm         P2P + Event-Bus Mesh
```
The final decisions page in your architecture document already identifies these choices: P2P + Event-Bus Mesh for swarm coordination, MVVM for field interface, MQTT for Base↔Cloud communication, and Layered Architecture for backend.

### Definition of Done
* Architecture layers are visible.
* Events highlight the correct layer.
* There are scenario buttons for controlled demos.
* A non-technical audience can follow the demo.

---

## Phase 8 — Testing, backup, and final demo script
**Duration:** 1.5 days

### Goal
Make sure the demo does not break during presentation.

### Tasks
* Test all demo scenarios.
* Add reset button.
* Add deterministic scenario mode.
* Prepare fallback video/screen recording.
* Prepare short explanation text.
* Write README.
* Deploy or package locally.

### Definition of Done
* App runs from a single command.
* Demo works without internet.
* Reset works.
* No console-breaking errors.
* Backup video exists.
* Team can present in under 7–10 minutes.

---

# 10. Final demo scenarios

You should prepare 4 scripted scenarios.

## Scenario 1 — Normal mission execution
### Purpose
Show basic workflow.
### Steps
1. Farmer starts mission.
2. Cloud sends mission command.
3. Mobile Base receives mission.
4. Swarm divides field.
5. Drones cover sectors.
6. Cloud receives telemetry.
### What to say
> “This shows the standard workflow: mission planning in the Cloud, command transmission to the Mobile Base, and autonomous execution by the Drone Swarm.”

---

## Scenario 2 — Drone failure and task redistribution
### Purpose
Show fault tolerance.
### Steps
1. Start mission.
2. Click **Fail Drone 2**.
3. Drone 2 stops moving and stops heartbeat.
4. System detects heartbeat timeout.
5. Event log shows `DRONE_FAILURE`.
6. Highest-battery drone becomes leader.
7. Failed sector is redistributed.
8. Mission continues.
### What to say
> “There is no central master drone. The swarm detects failure through heartbeat timeout and redistributes the failed drone’s remaining work.”
This is probably your strongest scenario.

---

## Scenario 3 — Rural network outage and sync recovery
### Purpose
Show offline-first architecture and MQTT-style communication.
### Steps
1. Start mission.
2. Toggle **Cloud Offline**.
3. Mission continues.
4. Cloud panel stops receiving updates.
5. Local cache counter increases.
6. Toggle **Cloud Online**.
7. Events sync in batches.
8. Cloud dashboard catches up.
### What to say
> “The Mobile Base Station acts as an edge node. It keeps the mission operational even when the cloud is unavailable, then replays cached events when the connection returns.”
This directly supports the rural/intermittent-network requirement.

---

## Scenario 4 — Full stress scenario
### Purpose
Show the complete architecture.
### Steps
1. Start mission.
2. Add obstacle.
3. Drone reroutes.
4. Toggle internet offline.
5. Fail one drone.
6. Swarm redistributes work.
7. Toggle internet online.
8. Cached events sync.
9. Mission completes.
### What to say
> “This combines real-time coordination, fault tolerance, offline synchronization, and cloud recovery in one demonstration.”

---

# 11. Minimum viable version vs ideal version

## Minimum viable version
You need this at least:
* 2D grid map
* 4 moving drones
* Sector assignment
* Coverage progress
* Event log
* Drone failure
* Leader election
* Sector redistribution
* Offline toggle
* Cached events
* Sync when online

This is enough for a strong presentation.

## Nice-to-have version
Add these only after the MVP works:
* Obstacles and rerouting
* Battery return-to-base
* Sound effects
* Score system
* Charts
* Real MQTT broker
* Backend persistence
* Multiple mission types: spraying / imaging

Do not start with the nice-to-have features.

---

# 12. Implementation priorities

Build in this order:
1. Visual map
2. Drones moving
3. Coverage grid
4. Events
5. Failure detection
6. Redistribution
7. Offline cache
8. Sync replay
9. Polish

Do **not** start with:
* Authentication
* Real users
* Real database schema
* Complex backend
* Real maps
* Drone physics
* 3D rendering
* Microservices
Those will consume time and will not help the architecture demo much.

---

# 13. How to explain the architecture through the prototype

During the demo, explicitly connect each visual element to an architectural decision.

| Visual feature | Architecture concept |
| :--- | :--- |
| Drones moving independently | P2P Drone Swarm |
| Heartbeat pulse | Failure detection |
| Failed drone recovery | Fault tolerance |
| Crown on selected drone | Temporary leader election |
| Reassigned cells | Dynamic task reallocation |
| Offline toggle | Rural network constraint |
| Local cache counter | Edge node storage |
| Batch sync animation | Circuit breaker / controlled MQTT replay |
| React dashboard panels | MVVM-style View/ViewModel separation |
| Event log | Event-Bus communication |
| Cloud panel | Layered Cloud Backend |

This matters because the professor is evaluating architecture, not just code.

---


# 15. Suggested final demo script

Use this exact order in the soutenance:

1. **Show architecture diagram.** “Our prototype simulates the four layers: Cloud Backend, MQTT communication, Mobile Base Station, and Drone Swarm.”
2. **Start normal mission.** “The farmer creates a mission. The cloud sends the command to the base station. The swarm receives it and divides the field.”
3. **Show event log.** “All communication is event-based. Here we see mission start, heartbeat, telemetry, and coverage events.”
4. **Fail Drone 2.** “Drone 2 stops sending heartbeat. The swarm detects failure and redistributes its sector.”
5. **Toggle network offline.** “The base station continues locally and caches events.”
6. **Toggle network online.** “Cached events are replayed in batches to avoid backend overload.”
7. **Finish mission.** “The system completes the mission despite drone failure and network interruption.”
8. **Conclude.** “The prototype validates our architectural choices: P2P for fault tolerance, MVVM for reactive field UI, MQTT/event bus for intermittent networks, and layered backend for centralized processing.”

---

# 16. Final recommendation

Build the **browser-only version first** with React, Phaser, Zustand, mitt, and Dexie. That gives you the highest chance of finishing in 2 weeks.

Then, only if you have time, add a small Node/MQTT backend. But the core demo should not depend on external services. Your final prototype should run locally even with no internet, because presentation-day reliability matters more than technical purity.