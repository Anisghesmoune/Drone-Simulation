import { fileURLToPath } from "node:url";

const defaultDbFile = fileURLToPath(new URL("../../data/daas.sqlite", import.meta.url));

export const env = {
  httpPort: Number(process.env.DAAS_HTTP_PORT ?? 4000),
  mqttTcpPort: Number(process.env.DAAS_MQTT_TCP_PORT ?? 1883),
  mqttWsPath: process.env.DAAS_MQTT_WS_PATH ?? "/mqtt",
  dbFile: process.env.DAAS_DB_FILE ?? defaultDbFile
};
