import http from "node:http";
import { env } from "./config/env.js";
import { createApp } from "./app.js";
import { openDatabase } from "./db/database.js";
import { EventRepository } from "./repositories/eventRepository.js";
import { MissionRepository } from "./repositories/missionRepository.js";
import { DashboardService } from "./services/dashboardService.js";
import { MissionService } from "./services/missionService.js";
import { MqttPublisher } from "./mqtt/mqttPublisher.js";
import { MqttSubscriber } from "./mqtt/mqttSubscriber.js";
import { attachBroker } from "./mqtt/broker.js";

const database = await openDatabase(env.dbFile);
const eventRepository = new EventRepository(database);
const missionRepository = new MissionRepository(database);
const publisher = new MqttPublisher();
const subscriber = new MqttSubscriber(eventRepository, missionRepository);
const dashboard = new DashboardService(missionRepository, eventRepository);
const missionService = new MissionService(missionRepository, publisher);
const app = createApp(missionService, missionRepository, eventRepository, dashboard);
const httpServer = http.createServer(app);

attachBroker(httpServer, env.mqttTcpPort, env.mqttWsPath);

httpServer.listen(env.httpPort, async () => {
  console.log(`[http] cloud backend listening on ${env.httpPort}`);
  const brokerUrl = `ws://127.0.0.1:${env.httpPort}${env.mqttWsPath}`;
  await publisher.connect(brokerUrl);
  await subscriber.connect(brokerUrl);
  console.log("[mqtt] cloud publisher/subscriber connected");
});
