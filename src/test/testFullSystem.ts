import http from "http";
import readline from "readline";

import { ReciverOperator } from "../reciver/ReciverOperator";
import { VisualizerOperator } from "../visualizer/VisualizerOperator";
import { VisualizerServer } from "../visualizer/VisualizerServer";

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function ask(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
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

function getState(): Promise<any> {
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        hostname: "127.0.0.1",
        port: 7000,
        path: "/state",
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

async function testDistinct(counter: number): Promise<void> {
  const response = await sendHttpLog({
    SenderTag: "TestDistinctSender",
    LogTag: "DistinctTest",
    LogID: counter,
    data: {
      channel: "Game",
      message: `Distinct log test number ${counter}`,
    },
  });

  console.log("\nDistinct log sent.");
  console.log(response);
}

async function testSerialLog(counter: number): Promise<void> {
  const response = await sendHttpLog({
    SenderTag: "TestSerialSender",
    LogTag: "PlayerPosition",
    LogID: counter,
    data: {
      channel: "Game",
      x: counter * 10,
      y: 0,
      z: counter * 5,
    },
  });

  console.log("\nSerialLog sent.");
  console.log(response);
}

async function testChannel(counter: number): Promise<void> {
  const channelName = `TestChannel${counter}`;

  const response = await sendHttpLog({
    SenderTag: "TestChannelSender",
    LogTag: "ChannelTest",
    LogID: counter,
    data: {
      channel: channelName,
      message: `This message is intended for ${channelName}`,
    },
  });

  console.log(`\nChannel test log sent to '${channelName}'.`);
  console.log(response);

  console.log(
    "\nNote: if the channel does not exist in VisualizerOperator, this log will only appear in Base Channel."
  );
}

async function printStateSummary(): Promise<void> {
  const state = await getState();

  console.log("\n--- Visualizer State Summary ---");

  for (const channel of state.channels) {
    console.log(
      `${channel.name}: ${channel.distinctLogs.length} distinct, ${channel.serialLogs.length} serial`
    );
  }
}

async function main(): Promise<void> {
  const reciver = new ReciverOperator();
  const visualizer = new VisualizerOperator();
  const visualizerServer = new VisualizerServer(visualizer);

  visualizer.addChannel("Game");
  visualizer.addChannel("Network");

  const gameChannel = visualizer
    .getChannels()
    .find((channel) => channel.name === "Game");

  if (gameChannel === undefined) {
    throw new Error("Game channel could not be created.");
  }

  visualizer.addSerialLog(gameChannel.id, "PlayerPosition");
  visualizer.addSerialLog(gameChannel.id, "FPS");

  reciver.subscribeToLogs(visualizer.informLog.bind(visualizer));

  visualizerServer.start();
  reciver.startReciver(false);

  await wait(700);

  console.log("\nFull system test started.");
  console.log("Viewer page: http://127.0.0.1:7000");
  console.log("HTTP log endpoint: http://127.0.0.1:8000/log");

  let counter = 1;
  let isRunning = true;

  while (isRunning) {
    const choice = await ask(
      "\nWhat do you want to test\n" +
        "a distinct\n" +
        "b serialLog\n" +
        "c channel\n" +
        "Q quit\n" +
        "> "
    );

    switch (choice.toLowerCase()) {
      case "a":
        await testDistinct(counter);
        counter++;
        await wait(300);
        await printStateSummary();
        break;

      case "b":
        await testSerialLog(counter);
        counter++;
        await wait(300);
        await printStateSummary();
        break;

      case "c":
        await testChannel(counter);
        counter++;
        await wait(300);
        await printStateSummary();
        break;

      case "q":
        isRunning = false;
        break;

      default:
        console.log("Unknown option. Use a, b, c, or Q.");
        break;
    }
  }

  console.log("\nStopping full system test...");

  reciver.stopReciver();
  visualizerServer.stop();

  console.log("Full system test finished.");
}

main().catch((error) => {
  console.error("Full system test failed:", error);
});