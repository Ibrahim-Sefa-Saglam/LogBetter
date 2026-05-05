import { ReciverOperator } from "./reciver/ReciverOperator";
import { VisualizorOperator } from "./visualizor/VisualizerOperator";

function main(): void {
  const reciverOpr = new ReciverOperator();
  const visualizor = new VisualizorOperator();

  visualizor.addChannel("Game");
  visualizor.addChannel("Network");

  const gameChannel = visualizor
    .getChannels()
    .find((channel) => channel.name === "Game");

  if (gameChannel !== undefined) {
    visualizor.addSerialLog(gameChannel.id, "PlayerPosition");
    visualizor.addSerialLog(gameChannel.id, "FPS");
  }

  reciverOpr.subscribeToLogs(visualizor.informLog.bind(visualizor));

  reciverOpr.startReciver(false);

  setInterval(() => {
    visualizor.printState();
  }, 3000);
}

main();