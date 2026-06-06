# DAAS PLATFORM
## Document d'Architecture Système
*Drone-as-a-Service · Agriculture de Précision*

| Informations du document | |
| :--- | :--- |
| **Projet** | DAAS — Drone-as-a-Service |
| **Version** | 1.0 |
| **Date** | 11 mai 2026 |
| **Statut** | Draft — Revue architecturale |
| **Audience** | Équipe technique, architectes, responsables projet |

***

**Table des matières**

***

## 1. Vue d'ensemble
La plateforme DAAS orchestre des essaims de drones pour l'agriculture de précision. 
L'architecture est composée de quatre couches distinctes, chacune choisie pour répondre à des contraintes spécifiques de fiabilité, réactivité et scalabilité.

| Couche | Nom | Pattern | Rôle principal |
| :--- | :--- | :--- | :--- |
| **4** | **Cloud Backend** | Layered Architecture | Traitement centralisé |
| **3** | **Communication** | MQTT (Event-Bus) | Transport async garanti réseau rural |
| **2** | **Mobile Base Station** | MVVM | Interface terrain temps réel |
| **1** | **Drone Swarm** | P2P + Event-Bus Mesh | Tolérance aux pannes |

***

## 2. Couche 1 — Drone Swarm

### 2.1 Pattern architectural : P2P + Event-Bus Mesh
Chaque drone est un nœud pair égal. Il n'existe pas de master unique, éliminant tout Single Point of Failure. Le médiateur Event-Bus découple les communications et permet l'entrée ou la sortie d'un drone sans reconfiguration.

| Pourquoi P2P ? | |
| :--- | :--- |
| **Résilience** | Si un drone tombe, les autres continuent sans reconfiguration |
| **Autonomie** | Redistribution automatique des secteurs en cas de panne |
| **Communication** | Mesh directe drone-à-drone, latence minimale |
| **Scalabilité** | Ajout/retrait de drones à chaud sans arrêt du système |

### 2.2 Architecture interne d'un nœud drone
Chaque drone embarque deux modules principaux reliés par un Event Bus local :
*   Autopilot Module — boucle temps réel 50 ms (contrôle stabilité et vol)
*   Path Planning Module — planification de trajectoire sur GPU
*   Local Event Bus — médiateur interne, relaie les événements vers le Mesh
*   Mesh Network Module — publie et souscrit les événements inter-drones
*   Proxy d'Offloading — route dynamiquement les calculs lourds (ex: traitement d'image) vers la Base Station si la batterie est critique.

### 2.3 Catalogue des événements du Swarm

| Event | Priorité | Description |
| :--- | :--- | :--- |
| **HEARTBEAT_SIGNAL** | Critique | Émis toutes les 500 ms — détection de panne |
| **OBSTACLE_DETECTED** | Critique | Diffusion immédiate à tout le swarm |
| **DRONE_FAILURE** | Critique | Déclenche protocole RTH et redistribution |
| **TRAJECTORY_CHANGE** | Critique | Mise à jour de coordonnées coordonnée |
| **COLLISION_ALERT** | Maximale | Priorité absolue — évitement immédiat |
| **SECTOR_COMPLETED** | Normale | Progression de mission, mise à jour carte |
| **BATTERY_STATUS** | Normale | Niveau batterie. Si critique, déclenche l'Offloading (transfert des calculs vers la Base Station) ou le RTH. |
| **SPRAY_DATA** | Normale | Mise à jour carte de couverture |
| **IMAGE_CAPTURED** | Normale | Agrégation données imagery |

### 2.4 Flux de tolérance aux pannes
Scénario : Drone 2 tombe en panne en cours de mission.
1. Drone 2 cesse d'émettre HEARTBEAT (timeout 500 ms)
2. L'Event Bus Mesh publie DRONE_FAILURE { droneId: D2, sector: Zone-B }
3. Élection d'un leader temporaire : drone avec la plus haute batterie (Drone 3)
4. Drone 3 publie SECTOR_REDISTRIBUTION : Zone-B-1 → D1, Zone-B-2 → D4
5. Mission continuée. Délai < 60 s. Zéro collision.

> *Pattern d'élection recommandé : Bully Algorithm ou Raft Consensus pour la désignation du leader temporaire.*

***

## 3. Couche 2 — Mobile Base Station

### 3.1 Pattern architectural : MVVM
Le pattern MVVM est adopté pour offrir une interface réactive aux techniciens terrain. Le data binding automatique garantit que toute donnée reçue du swarm met à jour les vues sans code manuel.

| Justification du MVVM | |
| :--- | :--- |
| **Réactivité** | Data binding auto — UI toujours synchronisée avec l'état du swarm |
| **Mode offline** | ViewModel gère l'état online/offline via le flag isOnline |
| **Multi-vues** | Map, Drone List et Alert Panel partagent un seul ViewModel |
| **Testabilité** | ViewModel testable indépendamment des vues et du modèle |

### 3.2 Structure des couches MVVM
**View Layer**
*   Map View — carte GPS en temps réel des drones
*   Drone List View — état et statut de chaque drone
*   Alert Panel — notifications critiques (batterie faible, panne, RTH)

**ViewModel — SwarmViewModel**
État central réactif exposé aux vues :
*   drones[] — liste et état de chaque drone, mise à jour auto
*   missionProgress — avancement global de la mission
*   alerts[] — file des alertes à afficher
*   isOnline : bool — bascule le mode offline/online
*   coverageMap — carte de couverture des cultures

**Model Layer**
*   Local Cache (SQLite) — stockage offline de toutes les données terrain
*   Event Bus Adapter — reçoit les événements du swarm, publie vers Cloud

### 3.3 Flux MVVM temps réel — exemple
> *Drone 3 publie BATTERY_LOW sur le mesh → Event Bus Adapter reçoit → Model met à jour → ViewModel.state.alerts.push() → Alert Panel, Drone List et Map View se mettent à jour instantanément via data binding. Aucun code de rafraîchissement manuel.*

***

## 4. Couche 3 — Communication MQTT

### 4.1 Pourquoi MQTT plutôt que REST ?
Le réseau rural est intermittent. REST (synchrone) bloquerait la Base Station et perdrait des données en cas de déconnexion. MQTT (asynchrone) stocke les messages dans le broker jusqu'à livraison garantie.

| REST vs MQTT | |
| :--- | :--- |
| **Modèle** | Asynchrone (publish/subscribe) |
| **Réseau coupé** | Messages stockés dans le broker |
| **Garantie** | QoS 0, 1 ou 2 (exactly-once) |
| **Adapté réseau rural** | Oui |

### 4.2 Topics MQTT

| Topic MQTT | Publisher | Subscriber | QoS |
| :--- | :--- | :--- | :--- |
| **daas/swarm/telemetry** | Base Station | Cloud Backend | 1 |
| **daas/swarm/images** | Base Station | Cloud Backend | 1 |
| **daas/mission/commands** | Cloud Backend | Base Station | 1 |
| **daas/alerts/critical** | Base Station | Cloud + App Farmers | 2 (exactly-once) |

### 4.3 Gestion offline et Circuit Breaker
Quand le réseau est indisponible, la Base Station stocke tous les événements dans le cache SQLite avec horodatage. Au retour du réseau, les messages sont rejoués dans l'ordre chronologique.

> *Pattern Circuit Breaker recommandé : envoi par batches progressifs (100 messages → pause → 100 messages) pour éviter de saturer le Cloud Backend lors du retour du réseau.*

***

## 5. Couche 4 — Cloud Backend

### 5.1 Pattern architectural : Layered Architecture
La Layered Architecture est choisie en raison de la taille d'équipe, du déploiement centralisé et de la complexité maîtrisée. Les microservices ajouteraient une overhead non justifiée à ce stade.

### 5.2 Couche Présentation
*   Web Portal (Farmers) — React/Vue, gestion des missions et visualisation
*   Mobile App (Fleet Managers) — React Native, suivi flotte et alertes

Communication avec la Business Logic via HTTP/REST.

### 5.3 Couche Business Logic

| Services métier | |
| :--- | :--- |
| **Mission Planning** | Définition zones géographiques, scheduling, validation des paramètres |
| **Fleet Management** | Monitoring hardware, dispatch techniciens, inventaire hubs |
| **Analytics Service** | Traitement images crop, génération health maps, rapports historiques |
| **Data Ingestion / Integration** | MQTT Subscriber — écoute le broker, traite les messages et les envoie |

### 5.4 Couche Data
*   PostgreSQL — missions, farmers, télémétrie structurée
*   Object Storage S3/MinIO — images crop haute résolution, health maps

***

## 6. Points d'amélioration identifiés
L'analyse de l'architecture révèle quatre problèmes à adresser avant la mise en production, ainsi qu'une suggestion bonus.

| # | Problème | Impact | Solution recommandée |
| :--- | :--- | :--- | :--- |
| **1** | Coordination initiale du swarm | Les drones ne savent pas qui couvre quoi au démarrage | Élection d'un leader temporaire (Bully / Raft). Base Station désigne Drone 1 comme leader initial. |
| **2** | Sécurité du réseau mesh | Signal radio interceptable, faux drone possible | Certificats par drone, chiffrement AES, liste blanche dans la Base Station. |
| **3** | Base Station = point unique de défaillance | Sans elle : plus de monitoring, plus de sync Cloud | Mode dégradé autonome : swarm continue, sauvegarde locale, sync au retour. |
| **4** | Flux mission Cloud → Swarm non défini | Missions créées par le Farmer ne parviennent pas aux drones | MQTT topic daas/mission/commands → Base Station → Event-Bus Mesh → MISSION_START. |

### 6.5 Suggestion bonus — Circuit Breaker
Après une coupure longue (ex. 3h), le broker MQTT peut accumuler des milliers de messages. Sans protection, le retour réseau provoque un flood du Cloud Backend.
*   État OUVERT (réseau coupé) : stockage et compression locale dans SQLite
*   État FERMÉ progressif (réseau revenu) : envoi par batches de 100 messages avec pause
*   Bénéfice : évite la saturation du backend et garantit l'intégrité des données

***

## 7. Décisions architecturales clés

| Décision | Pattern choisi | Alternative rejetée | Raison |
| :--- | :--- | :--- | :--- |
| **Coordination swarm** | **P2P + Event-Bus Mesh** | Architecture centralisée | Élimine le SPOF, résilience native |
| **Interface terrain** | **MVVM** | MVC / Redux | Data binding auto, support offline natif |
| **Comm. Base↔Cloud** | **MQTT async** | REST synchrone | Réseau rural intermittent, garantie QoS |
| **Backend** | **Layered Architecture** | Microservices | Équipe unique, complexité maîtrisée |

***
*DAAS Platform — Document d'Architecture Système — v1.0*