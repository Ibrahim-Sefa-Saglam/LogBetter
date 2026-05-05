import { LogMessage } from "../reciver/LogMessage";
import { ReciverOperator } from "../reciver/ReciverOperator";
import { VisualizorOperator } from "../visualizor/VisualizerOperator";

function sendFakeLog(reciver: ReciverOperator, log: LogMessage): void {
  reciver.logsManager.addLog(log);
}

function main(): void {
  const reciver = new ReciverOperator();
  const visualizer = new   VisualizorOperator ();

  visualizer.addChannel("Game");
  visualizer.addChannel("Network");

  const gameChannel = visualizer
    .getChannels()
    .find((channel) => channel.name === "Game");

  if (gameChannel === undefined) {
    throw new Error("Game channel was not created.");
  }

  visualizer.addSerialLog(gameChannel.id, "PlayerPosition");
  visualizer.addSerialLog(gameChannel.id, "FPS");

  reciver.subscribeToLogs(visualizer.informLog.bind(visualizer));

  console.log("\n--- Sending fake logs into Reciver LogsManager ---");

  sendFakeLog(
    reciver,
    new LogMessage("PlayerController", "PlayerPosition", 1, {
      channel: "Game",
      x: 10,
      y: 0,
      z: 5,
    })
  );

  sendFakeLog(
    reciver,
    new LogMessage("PlayerController", "PlayerPosition", 2, {
      channel: "Game",
      x: 20,
      y: 0,
      z: 8,
    })
  );

  sendFakeLog(
    reciver,
    new LogMessage("GameManager", "QuestStarted", 3, {
      channel: "Game",
      questName: "The Hire",
    })
  );

  sendFakeLog(
    reciver,
    new LogMessage("NetworkAdapter", "ConnectionOpened", 4, {
      channel: "Network",
      port: 9000,
    })
  );

  sendFakeLog(
    reciver,
    new LogMessage("UnknownSystem", "NoChannelLog", 5, {
      message: "This should only appear in Base Channel",
    })
  );

  console.log("\n--- Visualizer State After Logs ---");
  visualizer.printState();

  console.log("\n--- Blocking PlayerPosition SerialLog in Game Channel ---");
  visualizer.blockSerialLog(gameChannel.id, "PlayerPosition");

  sendFakeLog(
    reciver,
    new LogMessage("PlayerController", "PlayerPosition", 6, {
      channel: "Game",
      x: 999,
      y: 999,
      z: 999,
    })
  );

  console.log("\n--- Visualizer State After Block Test ---");
  visualizer.printState();

  const baseChannel = visualizer
    .getChannels()
    .find((channel) => channel.name === "Base Channel");

  const networkChannel = visualizer
    .getChannels()
    .find((channel) => channel.name === "Network");

  console.log("\n--- Simple Checks ---");

  console.log(
    "Base Channel exists:",
    baseChannel !== undefined ? "PASS" : "FAIL"
  );

  console.log(
    "Game serial logs count should be 0 after block:",
    gameChannel.serialLogs.size === 0 ? "PASS" : "FAIL"
  );

  console.log(
    "Game blocked list should contain PlayerPosition:",
    gameChannel.blockedSerialLogTags.includes("PlayerPosition")
      ? "PASS"
      : "FAIL"
  );

  console.log(
    "Network distinct logs should be 1:",
    networkChannel?.distinctLogs.length === 1 ? "PASS" : "FAIL"
  );

  console.log("\nTest finished.");
}

main();