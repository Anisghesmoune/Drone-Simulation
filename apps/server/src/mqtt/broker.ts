import http from "node:http";
import net from "node:net";
import aedes from "aedes";
import websocketStream from "websocket-stream";

type AedesBroker = {
  handle: (stream: unknown) => unknown;
  on: (event: string, handler: (client: { id?: string }) => void) => void;
};

export type BrokerHandles = {
  broker: AedesBroker;
  tcpServer: net.Server;
};

export function attachBroker(httpServer: http.Server, tcpPort: number, path: string): BrokerHandles {
  const broker = (aedes as unknown as () => AedesBroker)();
  const tcpServer = net.createServer(broker.handle);

  websocketStream.createServer({ server: httpServer, path }, broker.handle as unknown as () => void);

  tcpServer.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE") {
      console.warn(
        `[mqtt] tcp port ${tcpPort} already in use, continuing with websocket broker only`,
      );
      return;
    }

    console.error(`[mqtt] tcp broker failed: ${error.message}`);
  });

  broker.on("client", (client: { id?: string }) => {
    console.log(`[mqtt] connected ${client?.id}`);
  });

  broker.on("clientDisconnect", (client: { id?: string }) => {
    console.log(`[mqtt] disconnected ${client?.id}`);
  });

  tcpServer.listen(tcpPort, () => {
    console.log(`[mqtt] tcp broker listening on ${tcpPort}`);
  });

  return { broker, tcpServer };
}
