import http from "http";
import net from "net";
import { ReciverOperator } from "../reciver/ReciverOperator";
import { LogMessage } from "../reciver/LogMessage";


function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sendHttpLog(log: object): Promise<string> {
  const body = JSON.stringify(log);

  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        hostname: "127.0.0.1",
        port: 8000,
        path: "/log",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
        },
      },
      (response) => {
        let responseBody = "";

        response.on("data", (chunk) => {
          responseBody += chunk;
        });

        response.on("end", () => {
          resolve(responseBody);
        });
      }
    );

    request.on("error", reject);

    request.write(body);
    request.end();
  });
}

function sendTcpLog(log: object): Promise<string> {
  const body = JSON.stringify(log);

  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    let responseBody = "";

    client.connect(9000, "127.0.0.1", () => {
      client.write(body);
    });

    client.on("data", (data) => {
      responseBody += data.toString("utf-8");
    });

    client.on("end", () => {
      resolve(responseBody);
    });

    client.on("error", reject);
  });
}

async function main(): Promise<void> {
  const reciver = new ReciverOperator();

  reciver.subscribeToLogs((logMessage: LogMessage) => {
    console.log("\n[Test Subscriber] Log received:");
    console.log(logMessage.toTerminalString(String(logMessage.data["_protocol"])));
  });

  reciver.startReciver(false);

  await wait(500);

  console.log("\n--- Active Adapters ---");
  console.log(reciver.getActiveAdapterNames());

  console.log("\n--- Sending HTTP log ---");

  const httpResponse = await sendHttpLog({
    SenderTag: "TestHTTP",
    LogTag: "HTTPLog",
    LogID: 1,
    data: {
      message: "Hello from HTTP test",
      channel: "TestChannel",
    },
  });

  console.log("\nHTTP response:");
  console.log(httpResponse);

  console.log("\n--- Sending TCP log ---");

  const tcpResponse = await sendTcpLog({
    SenderTag: "TestTCP",
    LogTag: "TCPLog",
    LogID: 2,
    data: {
      message: "Hello from TCP test",
      channel: "TestChannel",
    },
  });

  console.log("\nTCP response:");
  console.log(tcpResponse);

  await wait(500);

  console.log("\n--- Reciver Status ---");
  console.log("Is running:", reciver.isReciverRunning());
  console.log("Log memory size:", reciver.getLogMemorySize());

  reciver.stopReciver();

  console.log("\nTest finished.");
}

main().catch((error) => {
  console.error("Test failed:", error);
});