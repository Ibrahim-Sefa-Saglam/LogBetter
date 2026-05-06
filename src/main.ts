import { ReciverOperator } from "./reciver/ReciverOperator";
import { VisualizerOperator } from "./visualizer/VisualizerOperator";
import { VisualizerServer } from "./visualizer/VisualizerServer";

function main(): void {
  const reciver = new ReciverOperator();
  const visualizer = new VisualizerOperator();
  const visualizerServer = new VisualizerServer(visualizer);

  
  visualizer.addChannel("Game");
  visualizer.addChannel("Network");

  const gameChannel = visualizer
    .getChannels()
    .find((channel) => channel.name === "Game");

  if (gameChannel !== undefined) {
    visualizer.addSerialLog(gameChannel.id, "PlayerPosition");
    visualizer.addSerialLog(gameChannel.id, "FPS");
  }

  reciver.subscribeToLogs(visualizer.informLog.bind(visualizer));
  
  visualizerServer.start();
  reciver.startReciver(false);

  console.log("BASE started.");
}

main();