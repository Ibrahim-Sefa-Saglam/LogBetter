import http from "http";

import { LogMessage } from "../reciver/LogMessage";
import { VisualizerOperator } from "../visualizer/VisualizerOperator";
import { VisualizerServer } from "../visualizer/VisualizerServer";

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getJson(path: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        hostname: "127.0.0.1",
        port: 7000,
        path,
        method: "GET",
      },
      (response) => {
        let body = "";

        response.on("data", (chunk) => {
          body += chunk;
        });

        response.on("end", () => {
          try {
            resolve(JSON.parse(body));
          } catch (error) {
            reject(error);
          }
        });
      }
    );

    request.on("error", reject);
    request.end();
  });
}

function postJson(path: string, body: object): Promise<any> {
  const bodyText = JSON.stringify(body);

  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        hostname: "127.0.0.1",
        port: 7000,
        path,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(bodyText),
        },
      },
      (response) => {
        let responseBody = "";

        response.on("data", (chunk) => {
          responseBody += chunk;
        });

        response.on("end", () => {
          try {
            resolve(JSON.parse(responseBody));
          } catch (error) {
            reject(error);
          }
        });
      }
    );

    request.on("error", reject);
    request.write(bodyText);
    request.end();
  });
}

function deleteJson(path: string, body: object): Promise<any> {
  const bodyText = JSON.stringify(body);

  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        hostname: "127.0.0.1",
        port: 7000,
        path,
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(bodyText),
        },
      },
      (response) => {
        let responseBody = "";

        response.on("data", (chunk) => {
          responseBody += chunk;
        });

        response.on("end", () => {
          try {
            resolve(JSON.parse(responseBody));
          } catch (error) {
            reject(error);
          }
        });
      }
    );

    request.on("error", reject);
    request.write(bodyText);
    request.end();
  });
}

async function main(): Promise<void> {
  const visualizer = new VisualizerOperator();
  const server = new VisualizerServer(visualizer);

  server.start();

  await wait(500);

  console.log("\n--- Test 1: Initial state ---");

  let state = await getJson("/state");

  const baseChannel = state.channels.find(
    (channel: any) => channel.name === "Base Channel"
  );

  console.log("Base Channel exists:", baseChannel !== undefined ? "PASS" : "FAIL");

  console.log("\n--- Test 2: Add channel through server ---");

  await postJson("/channels", {
    name: "Game",
  });

  state = await getJson("/state");

  const gameChannel = state.channels.find(
    (channel: any) => channel.name === "Game"
  );

  console.log("Game channel created:", gameChannel !== undefined ? "PASS" : "FAIL");

  if (gameChannel === undefined) {
    throw new Error("Game channel was not created.");
  }

  console.log("\n--- Test 3: Add SerialLog through server ---");

  await postJson("/serial-logs", {
    channelId: gameChannel.id,
    logTag: "PlayerPosition",
  });

  state = await getJson("/state");

  const updatedGameChannel = state.channels.find(
    (channel: any) => channel.name === "Game"
  );

  console.log(
    "PlayerPosition registered as SerialLog:",
    updatedGameChannel.serialLogTags.includes("PlayerPosition") ? "PASS" : "FAIL"
  );

  console.log("\n--- Test 4: Send logs directly to VisualizerOperator ---");

  visualizer.receiveLog(
    new LogMessage("PlayerController", "PlayerPosition", 1, {
      channel: "Game",
      x: 10,
      y: 0,
      z: 5,
    })
  );

  visualizer.receiveLog(
    new LogMessage("QuestManager", "QuestStarted", 2, {
      channel: "Game",
      questName: "The Hire",
    })
  );

  state = await getJson("/state");

  const gameAfterLogs = state.channels.find(
    (channel: any) => channel.name === "Game"
  );

  console.log(
    "Game has 1 SerialLog:",
    gameAfterLogs.serialLogs.length === 1 ? "PASS" : "FAIL"
  );

  console.log(
    "Game has 1 DistinctLog:",
    gameAfterLogs.distinctLogs.length === 1 ? "PASS" : "FAIL"
  );

  console.log("\n--- Test 5: Block SerialLog through server ---");

  await postJson("/block-serial-log", {
    channelId: gameChannel.id,
    logTag: "PlayerPosition",
  });

  state = await getJson("/state");

  const gameAfterBlock = state.channels.find(
    (channel: any) => channel.name === "Game"
  );

  console.log(
    "PlayerPosition is blocked:",
    gameAfterBlock.blockedSerialLogTags.includes("PlayerPosition")
      ? "PASS"
      : "FAIL"
  );

  console.log(
    "PlayerPosition removed from displayed SerialLogs:",
    gameAfterBlock.serialLogs.length === 0 ? "PASS" : "FAIL"
  );

  console.log("\n--- Test 6: Delete channel through server ---");

  await deleteJson("/channels", {
    channelId: gameChannel.id,
  });

  state = await getJson("/state");

  const deletedGameChannel = state.channels.find(
    (channel: any) => channel.name === "Game"
  );

  console.log(
    "Game channel deleted:",
    deletedGameChannel === undefined ? "PASS" : "FAIL"
  );

  server.stop();

  console.log("\nVisualizerServer test finished.");
}

main().catch((error) => {
  console.error("VisualizerServer test failed:", error);
});