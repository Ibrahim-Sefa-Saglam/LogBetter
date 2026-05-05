import { ReciverOperator } from "./reciver/ReciverOperator";

function main(): void {
  const reciverOpr = new ReciverOperator();


  reciverOpr.startReciver(true);
}

main();