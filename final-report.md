

**DAAS Platform**
# Drone-as-a-Service for Precision Agriculture
## Final Architecture Report

**Module:** Software Architecture  
**Professor:** Abdmeziem Mohamed Riyadh  

| Name | Role |
| :--- | :--- |
| Ghesmoune Anis | Team Leader |
| Azzouz Abdellah Aimen | Member |
| Benhebbadj Oussama | Member |
| Maraf Mohamed Islam | Member |
| Yanouche Sari | Member |

**Academic Year 2025/2026**

***

## Contents
**1 System Description 3**
1.1 Overview . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 3
1.2 Core Components . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 3
1.3 Stakeholders . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 4
1.4 Main Functions . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 5
1.5 Implementation Goals . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 5

**2 Quality Attribute Scenarios 6**
2.1 Introduction . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 6
2.2 QA1 – Availability . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 6
2.3 QA2 – Performance . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 8

**3 Architecture 12**
3.1 The Four-Layer Structure . . . . . . . . . . . . . . . . . . . . . . . . . . . 12
3.2 Inter-layer Communication . . . . . . . . . . . . . . . . . . . . . . . . . . 13
3.3 Layer 1 – Drone Swarm . . . . . . . . . . . . . . . . . . . . . . . . . . . . 14
3.3.1 Chosen Pattern: P2P + Event-Bus Mesh . . . . . . . . . . . . . . . 14
3.3.2 Internal Architecture of a Drone Node . . . . . . . . . . . . . . . . 15
3.3.3 Event Catalogue . . . . . . . . . . . . . . . . . . . . . . . . . . . 16
3.3.4 Fault Tolerance Flow . . . . . . . . . . . . . . . . . . . . . . . . . 16
3.4 Layer 2 – Mobile Base Station . . . . . . . . . . . . . . . . . . . . . . . . 17
3.4.1 Chosen Pattern: MVVM . . . . . . . . . . . . . . . . . . . . . . . 17
3.4.2 Structure of the MVVM Layers . . . . . . . . . . . . . . . . . . . 18
3.4.3 Real-Time Data Flow Example . . . . . . . . . . . . . . . . . . . . 19
3.5 Layer 3 – Communication Layer (MQTT) . . . . . . . . . . . . . . . . . . 19
3.5.1 Why MQTT Instead of REST . . . . . . . . . . . . . . . . . . . . 19
3.5.2 MQTT Topic Design . . . . . . . . . . . . . . . . . . . . . . . . . 20
3.5.3 Offline Mode and Circuit Breaker Pattern . . . . . . . . . . . . . . 20
3.6 Layer 4 – Cloud Backend . . . . . . . . . . . . . . . . . . . . . . . . . . . 21
3.6.1 Chosen Pattern: Layered Architecture . . . . . . . . . . . . . . . . 21
3.6.2 Presentation Layer . . . . . . . . . . . . . . . . . . . . . . . . . . 22
3.6.3 Business Logic Layer . . . . . . . . . . . . . . . . . . . . . . . . . 22
3.6.4 Data Layer . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 22
3.7 Key Architectural Decisions . . . . . . . . . . . . . . . . . . . . . . . . . 23
3.8 Identified Improvement Points . . . . . . . . . . . . . . . . . . . . . . . . 23

**4 Architecture and Quality Attributes 24**
4.1 Availability (QA1) . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 24
4.2 Performance (QA2) . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 24
4.3 Energy Efficiency . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 24

**5 Architectural Tactics 25**
5.1 Observer Pattern – Event-Bus Mesh (Layer 1) . . . . . . . . . . . . . . . . 25
5.1.1 Pattern Overview . . . . . . . . . . . . . . . . . . . . . . . . . . . 25
5.1.2 How It Applies in Our System . . . . . . . . . . . . . . . . . . . . 25
5.2 Mediator Pattern – MQTT Broker (Layer 3) . . . . . . . . . . . . . . . . . 27
5.2.1 Pattern Overview . . . . . . . . . . . . . . . . . . . . . . . . . . . 27
5.2.2 How It Applies in Our System . . . . . . . . . . . . . . . . . . . . 27
5.3 Proxy Pattern – Proxy Offloading Module (Layer 1) . . . . . . . . . . . . . 29
5.3.1 Pattern Overview . . . . . . . . . . . . . . . . . . . . . . . . . . . 29
5.3.2 How It Applies in Our System . . . . . . . . . . . . . . . . . . . . 29

**6 Conclusion 31**

***

# 1 System Description

## 1.1 Overview
The DAAS (Drone-as-a-Service) platform is a system that provides autonomous drone swarm services for precision agriculture. The idea is to give farmers a simple way to monitor and treat their crop fields without needing to manually operate each drone. A farmer defines a mission through a web portal or a ground station – for example, scan the north field or spray sector B – and the swarm takes care of everything else automatically.

The platform manages the full lifecycle of a mission: zone definition, task assignment to each drone, autonomous flight with obstacle avoidance, real-time monitoring from a field base station, data upload to a cloud backend, and AI-based crop health analysis. When something goes wrong during the mission, for example a drone runs low on battery or loses its connection, the system handles it without requiring the farmer to intervene.

The system is organized in four layers: the drone swarm itself, a mobile base station on the field, a communication layer, and a cloud backend. Each layer has a specific role and communicates with the others using well-defined protocols.

## 1.2 Core Components

**Drone Hardware:** each drone is equipped with GPS and IMU sensors for positioning, RGB and multispectral cameras for crop imaging, obstacle detection sensors, and a spray system with a pump and reservoir for pesticide or fertilizer application.

**Onboard Software:** an autopilot module handles flight stability and real-time control. A path planning module computes collision-free trajectories using A* or Boustrophedon (lawnmower) patterns. A resource monitoring module continuously estimates battery and spray consumption and triggers a return-to-base when needed.

**Swarm Coordinator:** a distributed coordination layer that divides the field into sectors, assigns one sector per drone, tracks mission progress, and automatically redistributes uncovered sectors when a drone leaves the swarm.

**Communication Layer:** an ad-hoc mesh network for drone-to-drone communication inside the swarm, and an MQTT broker for asynchronous communication between the base station and the cloud backend.

**Mobile Base Station:** a field application used by technicians to monitor all drones on a live GPS map, see alerts, and relay commands and data between the swarm and the cloud.

**Cloud Backend:** stores collected images and telemetry, runs AI models for crop health analysis and disease detection, and provides the web portal and mobile application used by farmers and fleet managers.

## 1.3 Stakeholders

*Table 1: System stakeholders and their main concerns*

| Stakeholder | Interest / Concern |
| :--- | :--- |
| Farmers / Agricultural Managers | Define missions easily, expect the system to work with minimal supervision, and want clear results about crop health. |
| Agricultural Experts and Researchers | Use collected data to study crop health trends and validate the system for research purposes. |
| Drone and Hardware Manufacturers | Concerned with hardware integration, maintenance, and safety compliance. |
| Software Development Team | Design, implement, and maintain the software. Focused on correctness, modularity, and meeting quality requirements. |
| Regulators / Airspace Authorities | Ensure drones respect flight rules: altitude limits, no-fly zones, and emergency landing procedures. |
| General Public / Environment | Benefit indirectly from reduced chemical usage and more sustainable farming practices. |

## 1.4 Main Functions

**Mission Definition and Launch:** the operator draws the target field on a map, selects a task type (scan, spray, or both), and sends the mission. The system splits the area into sectors and assigns one to each drone.

**Autonomous Path Planning:** each drone independently computes a collision-free path over its sector. Paths are recomputed in real time when an obstacle is detected.

**Obstacle Avoidance:** drones detect obstacles using rangefinders and cameras and adjust their path immediately without waiting for a ground command.

**Swarm Coordination and Task Redistribution:** the coordination layer tracks drone progress and automatically reassigns sectors when a drone returns to base early.

**Resource Monitoring:** each drone estimates its remaining battery and spray level continuously. When the estimated remaining charge is not enough to finish the current sector and return safely, the drone heads back to base and the event is logged.

**Crop Data Collection:** drones capture GPS-tagged images at regular intervals. Onboard AI flags anomalies immediately; detailed analysis is done in the cloud.

**Precision Spraying:** drones spray only over spots where a need was detected, based on sensor data or prior analysis results.

**Emergency Handling:** if a drone loses communication, detects a hardware fault, or enters an unsafe state, it enters a safe mode: hover and wait, or return to base. The rest of the swarm continues and adapts.

**Ground Station Monitoring and Alerts:** the operator dashboard shows all drones on a live map with color-coded status. Alerts appear immediately for critical events like low battery, drone failure, or incomplete coverage.

## 1.5 Implementation Goals

The prototype focuses on validating the main architectural decisions through a simulation. The key implementation objectives are:

* A discrete-event simulation using Python and SimPy, with configurable network latency and packet loss to test coordination under degraded conditions.
* Path planning implemented with A* and Boustrophedon patterns, and a visualizer built with Matplotlib to show drone positions and coverage in real time.
* A decentralized coordinator module that handles field division and dynamic task redistribution, with specific tests for the self-healing property.
* An FSM-based ground station dashboard with color-coded drone states (Idle, Mapping, Spraying, Returning).
* A communication layer connecting the simulation to the ground station via WebSockets or MQTT.
* Fault injection scenarios where battery depletion or communication loss is triggered manually to validate system availability.

***

# 2 Quality Attribute Scenarios

## 2.1 Introduction

This section defines the quality attribute scenarios that guide the architectural design of the DAAS platform. The goal of writing formal scenarios is to move from general requirements to precise and measurable conditions that we can use to evaluate our architecture. Each scenario follows the six-part template studied in class: source, stimulus, artifact, environment, response, and response measure.

The two primary quality attributes for this system are Availability and Performance. Availability is the most critical driver because the swarm must stay operational even when individual drones fail. Performance is equally important since the system must react to obstacles in real time. Energy efficiency is also addressed as part of the performance scenarios, given that battery life is a hard constraint that directly affects mission success.

## 2.2 QA1 – Availability

Availability is the most critical attribute for this system. The swarm operates in an open environment where hardware faults, battery depletion, and network interference are expected. The architecture must allow the mission to continue even when individual nodes fail.

*Table 2: Quality Attribute Scenario – Availability*

| Attribute | Availability |
| :--- | :--- |
| **Source** | Internal: hardware fault (motor or sensor failure) or battery depletion. External: network interference or signal loss. |
| **Stimulus** | A drone loses power, crashes, or loses its connection during an active mission. |
| **Artifact** | The Drone Swarm (Distributed Coordination Module) and the Onboard Autopilot. |
| **Environment** | During an active mission in a high-intensity agricultural field. |
| **Response** | The swarm detects the missing heartbeat. A temporary leader is elected. The remaining drones recalculate their paths to cover the failed drone’s sector. Drones with low battery initiate a Return-to-Home broadcast. |
| **Response Measure** | Zero collisions during reconfiguration. Mission continuity restored within 60 seconds. 100% data integrity for imaging tasks. All remaining drones return to base safely. |

*Table 3: Architectural tactics for Availability*

| Category | Tactic | Application |
| :--- | :--- | :--- |
| Detection | Heartbeat | Drones broadcast a ready signal every 500 ms via the mesh network. |
| Recovery | Reconfiguration | The Coordination Module recalculates sectors for the remaining active drones. |
| Prevention | Predictive Model | Battery levels are continuously monitored to trigger Return-to-Base before a failure occurs. |

## 2.3 QA2 – Performance

Real-time performance is critical for obstacle avoidance. A reaction time that exceeds 50 ms could result in a collision. The architecture must guarantee that the most time-sensitive tasks always have the computing resources they need.

*Table 4: Quality Attribute Scenario – Performance*

| Attribute | Performance |
| :--- | :--- |
| **Source** | Internal: onboard sensors (LiDAR, cameras) or the inter-drone mesh network. |
| **Stimulus** | A critical obstacle is detected, or a sudden coordinate change is received from a peer drone. |
| **Artifact** | Onboard Autopilot and Path Planning Module. |
| **Environment** | High-speed flight during a spraying or monitoring mission. |
| **Response** | The system processes the sensor data, computes a trajectory change, and adjusts motor speeds to execute it. |
| **Response Measure** | End-to-end latency from detection to motor adjustment under 50 ms. Jitter within ±5 ms. Throughput of at least 30 frames per second for vision-based navigation. |

*Table 5: Architectural tactics for Performance*

| Category | Tactic | Application |
| :--- | :--- | :--- |
| Control Resource Demand | Manage Sampling Rate | Sensor polling frequency is reduced during slow hover to free CPU cycles for background diagnostics. |
| Control Resource Demand | Limit Event Response | Coordinate updates are only processed when a drone has moved beyond a minimum distance, reducing network traffic. |
| Manage Resources | Parallel Computing | Path-planning computations are offloaded to a dedicated processing core. |
| Manage Resources | Introduce Concurrency | Separate threads handle time-critical trajectory logic and low-priority tasks like data logging. |
| Arbitrate Resources | Fixed-Priority Scheduling | Obstacle avoidance has the highest scheduling priority and preempts any other task to guarantee the 50 ms deadline. |

Battery life is also a hard constraint that directly affects mission success, and it is addressed as part of the performance concern. A drone that runs out of power prematurely reduces the coverage of the mission, so the architecture must optimize energy use at every stage of the flight.

*Table 6: Quality Attribute Scenario – Energy Efficiency*

| Attribute | Performance – Energy Efficiency |
| :--- | :--- |
| **Source** | Internal: Energy Monitoring System and Battery Management Unit (BMU). |
| **Stimulus** | Transition of a drone from a transit state to an active mission state (spraying or high-resolution imaging). |
| **Artifact** | Onboard Mission Planner and Communication Module. |
| **Environment** | Operational: high-temperature conditions, which increase cooling power consumption. |
| **Response** | The system scales back non-critical compute tasks, the mesh reduces transmission power for short-range neighbors, and path optimization accounts for wind resistance. |
| **Response Measure** | Mission duration extended by at least 15% compared to a non-optimized profile. Onboard CPU/GPU utilization reduced by 20% during low-complexity transit phases. |

*Table 7: Architectural tactics for Energy Efficiency*

| Category | Tactic | Application |
| :--- | :--- | :--- |
| Reduce Demand | DVFS (Dynamic Voltage /Frequency Scaling) | Processor clock speed is reduced during simple hover or straight-line transit. |
| Reduce Demand | Approximate Computing | During low-priority monitoring, simpler algorithms are used to reduce CPU consumption. |
| Manage Resources | Component Shutdown | Sensors such as high-intensity LiDAR or the spray pump are powered down when not required. |
| Manage Resources | Energy-Aware Routing | The mesh selects communication paths that minimize transmission power. |
| Control Demand | Offloading | When a stable link to the Base Station is available, heavy processing tasks are offloaded to its powered hardware. |

***

# 3 Architecture

## 3.1 The Four-Layer Structure

The DAAS platform is organized in four distinct layers. Each layer has its own role and communicates with adjacent layers using well-defined protocols. The choice to separate the system into layers follows the Layered Architecture style, which restricts dependencies so that a change in one layer does not force changes in other layers.

*Table 8: Overview of the four layers and their architectural patterns*

| Layer | Name | Pattern | Main Role |
| :--- | :--- | :--- | :--- |
| 4 | Cloud Backend | Layered Architecture | Centralized data processing and analysis |
| 3 | Communication | MQTT (Event-Bus) | Async transport, handles poor rural connectivity |
| 2 | Mobile Base Station | MVVM | Real-time terrain interface and monitoring |
| 1 | Drone Swarm | P2P + Event-Bus Mesh | Fault-tolerant autonomous coordination |

The diagram below shows a high-level view of how the four layers are connected.

*[Diagram Placeholder: Figure 1: High-level overview of the four layers of the DAAS platform. This diagram shows Layer 1 (Drone Swarm), connecting via Event Bus Mesh to Layer 2 (Mobile Base Station), connecting via publish/subscribe to Layer 3 (Communication MQTT), connecting via publish/subscribe to Layer 4 (Cloud Backend).]*

## 3.2 Inter-layer Communication

Between Layer 1 (Drone Swarm) and Layer 2 (Base Station), communication uses an Event Bus Mesh over a local ad-hoc wireless network. Between Layer 2 (Base Station) and Layer 3 (MQTT Broker), communication is asynchronous using the MQTT publish/subscribe protocol. Between Layer 3 (MQTT Broker) and Layer 4 (Cloud Backend), the same MQTT protocol is used. The Cloud Backend also exposes HTTP/REST endpoints that are consumed by the web portal and mobile application used by farmers and fleet managers.

## 3.3 Layer 1 – Drone Swarm

### 3.3.1 Chosen Pattern: P2P + Event-Bus Mesh

The drone swarm uses a Peer-to-Peer (P2P) topology combined with an Event-Bus Mesh. In this architecture, every drone is an equal peer node. There is no single master drone that controls all the others. Instead, drones communicate by publishing and subscribing to events on a shared mesh bus.

We chose this pattern mainly because of the availability requirement. In a centralized coordination model, if the master node fails the whole swarm stops. With P2P, the failure of one drone does not stop the others – they detect the failure through the heartbeat mechanism and continue the mission autonomously.

The Event-Bus acts as a mediator that decouples the drones from each other. A drone does not need to know the addresses of the other drones; it just publishes an event and any interested drone will receive it. This also makes it easy to add or remove drones at runtime without reconfiguring the whole system.

*[Diagram Placeholder: Figure 2: Layer 1 – Drone Swarm internal structure: P2P + Event-Bus Mesh. Displays multiple drone nodes communicating via a centralized Event Bus Mesh with topics like HEARTBEAT, OBSTACLE, FAILURE, etc., and shows internal drone components (Local Event Bus, Path Planning, Autopilot, Proxy Offloading).]*

### 3.3.2 Internal Architecture of a Drone Node

Each drone in the swarm runs the same software stack. The internal modules are connected through a local Event Bus that decouples them and allows concurrent execution.

*   **Autopilot Module:** the main real-time control loop running at 50 ms intervals. It handles flight stability and low-level motor control.
*   **Path Planning Module:** computes the flight trajectory using A* or Boustrophedon patterns. It runs on the drone’s GPU to meet the 50 ms latency requirement defined in QA2.
*   **Local Event Bus:** an internal mediator that connects the modules inside the drone and relays events to the mesh network.
*   **Mesh Network Module:** handles publish and subscribe operations with the other drones over the ad-hoc wireless mesh.
*   **Proxy Offloading Module:** monitors the battery level and dynamically routes heavy computation tasks (such as image processing) to the Base Station when the battery is low, as described in the energy efficiency scenario.

The Orchestrator drone (Drone 1, elected as leader) has an additional component: it holds the global mission state, distributes sectors to other drones at startup, and triggers the redistribution protocol when a drone fails.

**Coverage-Aware Sector Coordination:** At mission startup, the Orchestrator receives the mission area from the Base Station and divides it into sectors according to the number of active drones, their remaining battery level, spray level, distance from the sector, and required return-to-base reserve. During execution, drones continuously publish progress updates through the Event-Bus Mesh, allowing the swarm to maintain a shared coverage map of completed, active, and uncovered areas.

Before spraying, each drone checks the shared mission progress state. If an area has already been treated or marked as completed, the drone does not spray it again. If crossing that area is necessary for navigation, the drone only passes through it with the spray system disabled.

When a drone fails or returns to base early, the coordinator identifies only the unfinished part of that drone’s sector. This remaining work is redistributed among the available drones based on usable battery, spray level, distance to the unfinished area, and safe return-to-base requirements. Drones with insufficient battery are excluded from extra assignments and return to base safely.

### 3.3.3 Event Catalogue

The table below lists all events that circulate on the Event-Bus Mesh, with their priority and description.

*Table 9: Event catalogue for the Drone Swarm mesh*

| Event | Priority | Description |
| :--- | :--- | :--- |
| COLLISION_ALERT | Maximum | Immediate collision avoidance, highest scheduling priority |
| HEARTBEAT_SIGNAL | Critical | Emitted every 500 ms to allow failure detection |
| OBSTACLE_DETECTED | Critical | Broadcast to the whole swarm immediately |
| DRONE_FAILURE | Critical | Triggers RTH protocol and sector redistribution |
| TRAJECTORY_CHANGE | Critical | Coordinate update for synchronized coverage |
| SECTOR_COMPLETED | Normal | Updates mission progress and coverage map |
| BATTERY_STATUS | Normal | Battery level; if critical, triggers Offloading or RTH |
| SPRAY_DATA | Normal | Updates the coverage map with spraying data |
| IMAGE_CAPTURED | Normal | Aggregates imagery data for cloud upload |
| COVERAGE_UPDATE | Normal | Updates the shared mission progress map with completed, active, and uncovered areas |

### 3.3.4 Fault Tolerance Flow

The following scenario shows how the system handles a drone failure, which is the main availability scenario from Section 2.

1.  Drone 2 stops emitting its `HEARTBEAT_SIGNAL` (timeout after 500 ms).
2.  The Event-Bus Mesh publishes a `DRONE_FAILURE{droneId: D2, sector: Zone-B}` event.
3.  A temporary leader election is triggered. The drone with the highest remaining battery level takes the coordinator role (using Bully Algorithm or Raft Consensus).
4.  The elected leader publishes `SECTOR_REDISTRIBUTION`: Zone-B-1 is assigned to Drone 1, Zone-B-2 is assigned to Drone 4.
5.  The mission continues. The total reconfiguration delay is under 60 seconds, and zero collisions occur during the transition.

This flow directly satisfies the response measure defined in QA1: mission continuity restored within 60 seconds, zero collisions, and 100% coverage map integrity.

## 3.4 Layer 2 – Mobile Base Station

### 3.4.1 Chosen Pattern: MVVM

The Mobile Base Station is the field interface used by technicians to monitor the swarm in real time. We chose the MVVM (Model-View-ViewModel) pattern for this layer because it provides automatic data binding between the UI and the application state. Every time the drone swarm sends an update, the interface refreshes automatically without any manual refresh code.

Another important reason for choosing MVVM is the offline mode requirement. When the network is unavailable, the ViewModel manages the `isOnline` flag and switches to local data cached in SQLite. The technician can still see the last known state of each drone even without connectivity.

*[Diagram Placeholder: Figure 3: Layer 2 – Mobile Base Station: MVVM architecture and data flow. Shows the Model, VM, and View layers connected through data binding, and an Event Bus Adapter receiving events from the swarm mesh.]*

### 3.4.2 Structure of the MVVM Layers

**View Layer:**
*   *Map View:* shows a live GPS map with all drone positions updated in real time.
*   *Drone List View:* displays the status and current state of each drone.
*   *Alert Panel:* shows critical notifications such as low battery, drone failure, or Return-To-Home (RTH) activation.

**ViewModel (SwarmViewModel):** The central reactive state object that all views bind to. It exposes:
*   `drones[]` – the list and current state of all drones, updated automatically.
*   `missionProgress` – the global progress of the current mission.
*   `alerts[]` – the queue of alerts to display.
*   `isOnline: bool` – switches between online and offline mode.
*   `coverageMap` – the current field coverage map.

**Model Layer:**
*   *Local Cache (SQLite):* stores all terrain data offline and provides persistence in case of network loss.
*   *Event Bus Adapter:* receives events from the swarm mesh and pushes them to the ViewModel. When the network returns, it publishes accumulated data to the MQTT Broker.

### 3.4.3 Real-Time Data Flow Example

The following example shows how a battery alert propagates through the MVVM layers:

1.  Drone 3 publishes a `BATTERY_LOW` event on the mesh network.
2.  The Event Bus Adapter (Model layer) receives the event.
3.  The Model updates the internal state and triggers the ViewModel.
4.  The ViewModel pushes the alert to `alerts[]`.
5.  The Alert Panel, Drone List View, and Map View all update instantly through data binding – no manual refresh code is needed.

This separation between the View and the Model through the ViewModel also makes the system easier to test: the ViewModel can be tested independently from any UI component.

## 3.5 Layer 3 – Communication Layer (MQTT)

### 3.5.1 Why MQTT Instead of REST

The communication between the Base Station and the Cloud Backend uses the MQTT protocol with a publish/subscribe model. The main reason we did not choose REST is that the rural environment has unreliable and intermittent connectivity.

With a synchronous REST approach, if the network is down, the Base Station would block waiting for a response and lose data. With MQTT, messages are stored in the broker with a Quality of Service (QoS) guarantee and delivered when the connection is restored. This directly supports the availability and modifiability requirements.

*Table 10: REST vs MQTT comparison for the DAAS communication layer*

| Criterion | REST (rejected) | MQTT (chosen) |
| :--- | :--- | :--- |
| Communication model | Synchronous request/response | Asynchronous publish/subscribe |
| Network disconnection | Request fails and data is lost | Messages stored in broker until delivery |
| Delivery guarantee | None by default | QoS 0, 1, or 2 (exactly-once) |
| Suitable for rural networks | No | Yes |

### 3.5.2 MQTT Topic Design

The table below shows the topics used in the system, with their publishers, subscribers, and QoS levels.

*Table 11: MQTT topic catalogue*

| Topic | Publisher | Subscriber | QoS |
| :--- | :--- | :--- | :--- |
| `daas/swarm/telemetry` | Base Station | Cloud Backend | 1 |
| `daas/swarm/images` | Base Station | Cloud Backend | 1 |
| `daas/mission/commands` | Cloud Backend | Base Station | 1 |
| `daas/alerts/critical` | Base Station | Cloud + Farmer App | 2 |

QoS level 2 (exactly-once) is used only for critical alerts because it has more overhead. For telemetry and images, QoS 1 (at-least-once) is sufficient since duplicate messages can be handled on the cloud side.

### 3.5.3 Offline Mode and Circuit Breaker Pattern

When the network is unavailable, the Base Station stores all outgoing events in the local SQLite cache with a timestamp. When the connection returns, the events are replayed in chronological order.

However, after a long disconnection (for example, 3 hours), the broker could accumulate thousands of messages. Sending them all at once when the network returns would flood the Cloud Backend. To prevent this, we apply the Circuit Breaker pattern:

*   **Open state (network down):** all events are stored and compressed in the local SQLite cache.
*   **Closing state (network restored):** messages are sent in batches of 100 with a short pause between each batch, to avoid saturating the backend.

## 3.6 Layer 4 – Cloud Backend

### 3.6.1 Chosen Pattern: Layered Architecture

The Cloud Backend uses a classic three-tier Layered Architecture. We considered microservices as an alternative, but decided against it because the team is small and the complexity of managing multiple independently deployed services would not be justified at this stage. The Layered Architecture gives a clear separation of concerns where each layer can only communicate with the layer directly below it, which makes the code easier to maintain and test.

*[Diagram Placeholder: Figure 4: Layer 4 – Cloud Backend: Layered Architecture with MQTT integration. Displays the Couche Business (Mission Planning, Fleet Management, Analytics Service) interacting with Couche Data (PostgreSQL, Object Storage) and a MQTT broker interface.]*

### 3.6.2 Presentation Layer

The presentation layer contains the user interfaces that communicate with the business logic through HTTP/REST calls.

*   **Web Portal (Farmers):** built with React/Vue. Allows farmers to define missions on a map, launch the swarm, and visualize crop health analysis results.
*   **Mobile Application (Fleet Managers):** built with React Native. Used by fleet managers to monitor drone status, manage the hardware inventory, and receive alerts.

### 3.6.3 Business Logic Layer

*   **Data Ingestion and Integration:** the MQTT subscriber component. It listens to the broker, processes incoming messages, and routes them to the correct business service. It is the entry point for all data coming from the swarm.
*   **Mission Planning Service:** manages the definition of geographic zones, schedules missions, and validates mission parameters before they are sent to the Base Station.
*   **Fleet Management Service:** monitors hardware status, handles technician dispatch, and manages hub inventory.
*   **Analytics Service:** processes crop images, generates health maps, and produces historical reports. Its output is also published back to the swarm as mission commands via the MQTT topic `daas/mission/commands`.

### 3.6.4 Data Layer

*   **PostgreSQL:** stores structured data including missions, farmer profiles, telemetry records, and audit logs. Accessed by the business layer through an ORM/Query Builder.
*   **Object Storage (S3/MinIO):** stores large binary files such as high-resolution crop images and health maps. Accessed through the S3 API.

## 3.7 Key Architectural Decisions

*Table 12: Architecture Decision Records (ADR)*

| Decision | Chosen Pattern | Rejected Alternative | Reason |
| :--- | :--- | :--- | :--- |
| Swarm coordination | P2P + Event-Bus Mesh | Centralized architecture | Removes the single point of failure, native fault tolerance |
| Terrain interface | MVVM | MVC / Redux | Automatic data binding, built-in offline state management |
| Base-to-Cloud comm. | MQTT async | REST synchronous | Rural networks are intermittent, MQTT guarantees delivery with QoS |
| Cloud backend | Layered Architecture | Microservices | Single team, manageable complexity, no need for distributed deployment |

## 3.8 Identified Improvement Points

During the architectural review, we identified several problems that should be addressed before moving to a production deployment.

**Problem 1 – Initial Swarm Coordination:** At mission startup, drones do not know which drone covers which sector. We address this by designating Drone 1 (closest to the Base Station) as the initial Orchestrator. It receives the mission from the Base Station and distributes sectors to other drones. If Drone 1 fails, the drone with the best remaining battery takes over. This avoids any static single point of failure.

**Problem 2 – Base Station as Single Point of Failure:** If the Base Station goes down, there is no more monitoring and no cloud synchronization. The solution is to add a degraded autonomous mode: the swarm continues with the mission using the last known sector assignments, saves data locally, and synchronizes with the cloud when the Base Station comes back online.

**Problem 3 – Mission Flow from Cloud to Swarm:** The flow that connects a mission created by the farmer in the web portal to the drones is the following: the Cloud Backend publishes to the MQTT topic `daas/mission/commands`, the Base Station subscribes and receives the command, then injects a `MISSION_START` event into the Event-Bus Mesh, and Drone 1 (Orchestrator) picks it up and distributes sectors.

***

# 4 Architecture and Quality Attributes

This section maps the architectural decisions back to the quality attribute scenarios defined in Section 2.

## 4.1 Availability (QA1)

The P2P + Event-Bus Mesh in Layer 1 directly addresses this quality attribute. Because there is no single master drone, the failure of any node – including the current orchestrator – does not stop the mission. The heartbeat mechanism (500 ms interval) ensures fast detection, and the leader election protocol (Bully or Raft) restores coordination in under 60 seconds. The offline mode of the Base Station (Layer 2) and the MQTT QoS guarantees (Layer 3) also contribute to availability at higher levels.

## 4.2 Performance (QA2)

The 50 ms end-to-end latency requirement for obstacle avoidance is met through the following architectural choices: the Autopilot loop runs at a fixed 50 ms cycle, path planning is offloaded to the drone’s GPU (separate core), and the Fixed-Priority Scheduler gives obstacle avoidance the highest priority. The Event Bus Mesh uses threshold-based filtering to reduce network traffic – coordinate updates are only propagated when a drone has moved beyond a minimum distance.

## 4.3 Energy Efficiency

The Proxy Offloading module in each drone handles the energy constraint. When battery is low, heavy tasks are routed to the Base Station instead of running on the drone’s hardware. The DVFS (Dynamic Voltage/Frequency Scaling) tactic is applied by reducing processor clock speed during simple transit phases. Non-critical sensors (LiDAR, spray pump) are powered down when not needed for the current mission segment.

***

# 5 Architectural Tactics

## 5.1 Observer Pattern – Event-Bus Mesh (Layer 1)

### 5.1.1 Pattern Overview

The Observer pattern defines a one-to-many dependency between objects. When the subject changes state, all registered observers are notified and updated automatically. This allows components to react to events without being tightly coupled to the component that produced them.

In the DAAS platform, the Event-Bus Mesh in Layer 1 is a direct application of the Observer pattern. The mesh acts as the subject: when a drone publishes an event (for example, `DRONE_FAILURE` or `HEARTBEAT_SIGNAL`), the mesh notifies all drones that have subscribed to that event type. Each drone acts as an observer that reacts to relevant events without needing to know which specific drone sent them.

### 5.1.2 How It Applies in Our System

Each drone node contains a Local Event Bus that registers the drone as an observer on the shared mesh for specific event types. When the Orchestrator detects a failure and publishes a `SECTOR_REDISTRIBUTION` event, only the drones subscribed to that event type react – they update their path planning and take over the uncovered sectors. Drones that are not affected simply ignore it.

The Base Station Adapter is also an observer on the mesh. It listens to all terrain events (`BATTERY_STATUS`, `DRONE_FAILURE`, `IMAGE_CAPTURED`) and forwards them to the MQTT Broker for cloud synchronization. This means the swarm does not need to know anything about the cloud infrastructure – it just publishes events locally and the adapter handles the rest.

This pattern is what makes the swarm self-organizing: no component polls another for updates, and no central dispatcher is needed. The system reacts to events as they happen.

*[Diagram Placeholder: Figure 5: Observer pattern – Event-Bus Mesh class diagram. Shows the Subject/Observer relationship mapped to EventBusMesh, DroneOrchestrator, BaseStationAdapter, and DroneWorker classes.]*

*Table 13: Observer pattern roles in the Event-Bus Mesh*

| Element | Role in the Pattern |
| :--- | :--- |
| Event-Bus Mesh | Subject – receives published events from any drone and notifies all registered observers for that event type. |
| Drone Orchestrator | Concrete Observer – listens to `HEARTBEAT_SIGNAL` and `DRONE_FAILURE` events to trigger leader election and sector redistribution. |
| Drone Worker | Concrete Observer – listens to `SECTOR_REDISTRIBUTION`, `OBSTACLE_DETECTED`, and `TRAJECTORY_CHANGE` events to update its path. |
| Base Station Adapter | Concrete Observer – listens to all terrain events and forwards them to the MQTT Broker for cloud synchronization. |

## 5.2 Mediator Pattern – MQTT Broker (Layer 3)

### 5.2.1 Pattern Overview

The Mediator pattern defines an object that encapsulates how a set of components interact. Instead of components communicating directly with each other, they all go through the mediator. This removes direct dependencies between them: each component only needs to know about the mediator, not about the other components.

In the DAAS platform, the MQTT Broker plays the role of the mediator between the Base Station (Layer 2) and the Cloud Backend (Layer 4). The Base Station publishes telemetry, images, and alerts to specific topics on the broker. The Cloud Backend subscribes to those topics and receives the data. Neither of them knows about the other directly. The broker handles routing, queuing, and delivery guarantees.

### 5.2.2 How It Applies in Our System

Without the broker, the Base Station would need to know the address and API of the Cloud Backend, and the Cloud Backend would need to maintain an open connection to the Base Station. Any change on one side would affect the other. With the broker as mediator, the two components are fully decoupled.

This also means that adding a new subscriber – for example, a third-party analytics service – does not require any change on the Base Station side. It just subscribes to the relevant topic. The QoS mechanism of MQTT reinforces this: the broker guarantees delivery to all subscribers even if they were temporarily offline, without the publisher needing to know or care about the subscriber’s availability. This directly supports the Availability quality attribute.

*[Diagram Placeholder: Figure 6: Mediator pattern – MQTT Broker class diagram. Shows the MQTTBroker acting as a Mediator for Colleagues: BaseStation, CloudBackend, and FarmerApp.]*

*Table 14: Mediator pattern roles in the MQTT communication layer*

| Element | Role in the Pattern |
| :--- | :--- |
| MQTT Broker | Mediator – centralizes all inter-layer communication, routes messages by topic, enforces QoS guarantees. |
| Base Station | Colleague – publishes telemetry, images, and alerts. Subscribes to mission commands. Never contacts the Cloud Backend directly. |
| Cloud Backend | Colleague – subscribes to telemetry, images, and alerts. Publishes mission commands. Never contacts the Base Station directly. |
| Farmer App | Colleague – subscribes to critical alerts. Receives notifications without any direct link to the Base Station. |

## 5.3 Proxy Pattern – Proxy Offloading Module (Layer 1)

### 5.3.1 Pattern Overview

The Proxy pattern provides a surrogate object that controls access to another object. The client interacts only with the proxy through a shared interface, and the proxy decides how and where the actual work gets done. This allows the system to add logic such as access control, caching, or redirection without the client knowing anything about it.

In the DAAS platform, the Proxy Offloading Module on each drone implements this pattern. The drone’s internal modules (autopilot, path planning) request computation through a common interface. The proxy intercepts the request, checks the current battery level, and decides whether to process it locally on the drone or forward it to the Base Station’s powered hardware.

### 5.3.2 How It Applies in Our System

When the battery is above the critical threshold, the proxy delegates computation to the `LocalDroneProcessor`, and the drone operates normally. When the battery drops below the threshold, the proxy transparently redirects the same request to the `BaseStationProcessor` over the mesh network. The calling module does not change its behavior – it always calls the same interface.

This is important for the energy efficiency quality attribute. Heavy tasks like image analysis or complex path replanning consume significant CPU and GPU resources on the drone. By offloading them to the Base Station when battery is low, the drone extends its operational time and reduces the chance of a premature return-to-base. The proxy makes this decision automatically at runtime without any manual intervention.

*[Diagram Placeholder: Figure 7: Proxy pattern – Proxy Offloading Module class diagram. Details ComputeService acting as the interface for ProxyOffloadingModule, delegating to LocalDroneProcessor or BaseStationProcessor based on BatteryMonitor levels.]*

*Table 15: Proxy pattern roles in the Proxy Offloading Module*

| Element | Role in the Pattern |
| :--- | :--- |
| ComputeService | Subject interface – the common interface that both the proxy and the real processor implement. |
| ProxyOffloadingModule | Proxy – intercepts computation requests, checks battery level, and decides where to delegate the task. |
| LocalDroneProcessor | Real Subject – handles computation locally when battery is sufficient. |
| BaseStationProcessor | Remote Real Subject – receives offloaded tasks from the proxy and returns results over the mesh. |
| BatteryMonitor | Helper – queried by the proxy to determine whether local processing is safe at the current battery level. |

***

# 6 Conclusion

The DAAS platform architecture addresses the main challenges of a real-time autonomous drone swarm system for agricultural use. The four-layer design provides a clear separation of concerns, where each layer uses an architectural pattern that is appropriate for its specific constraints.

Layer 1 uses a P2P + Event-Bus Mesh to eliminate single points of failure and allow autonomous fault recovery. Layer 2 uses MVVM to provide a reactive terrain interface with native offline support. Layer 3 uses MQTT to guarantee message delivery over unreliable rural networks. Layer 4 uses a Layered Architecture to keep the cloud backend manageable for a small team.

The most important quality attributes – Availability and Performance – are all addressed by specific design decisions that are embedded in the architecture. The improvement points identified in Section 3 give a clear direction toward a more robust system for production deployment.