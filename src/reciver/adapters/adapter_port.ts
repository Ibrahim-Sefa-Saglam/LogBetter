/**
 * AdapterPort
 *
 * Raw TCP port-to-port adapter.
 */

import net, { Server, Socket } from "net";

import { PortConfig } from "../configs/port_config";
import { AdapterInterface } from "../interfaces/AdapterInterface";
import { LogsManager } from "../logs/LogsManager";
import { LogMessage } from "../LogMessage";
import { MessageFormatter } from "../MessageFormatter";

export const CONFIG_MODULE = "port_config";
export const CONFIG_CLASS = "PortConfig";

export class AdapterPort implements AdapterInterface {
  private config: PortConfig;
  private logsManager: LogsManager;
  private formatter: MessageFormatter;
  private serverSocket: Server | null;
  private isRunning: boolean;

  constructor(config: PortConfig, logsManager: LogsManager) {
    this.config = config;
    this.logsManager = logsManager;
    this.formatter = new MessageFormatter(config);
    this.serverSocket = null;
    this.isRunning = false;
  }

  public getName(): string {
    return "AdapterPort";
  }

  public start(): void {
    if (this.isRunning) {
      return;
    }

    this.serverSocket = net.createServer((clientSocket: Socket) => {
      this.handleClient(clientSocket);
    });

    this.serverSocket.listen(this.config.port, this.config.host, () => {
      this.isRunning = true;

      console.log(
        `${this.getName()} started at TCP ${this.config.host}:${this.config.port}`
      );
    });

    this.serverSocket.on("error", (error) => {
      console.error(`[${this.getName()}] Server error:`, error);
    });
  }

  public stop(): void {
    this.isRunning = false;

    if (this.serverSocket !== null) {
      this.serverSocket.close();
      this.serverSocket = null;
    }
  }

  private handleClient(clientSocket: Socket): void {
    clientSocket.once("data", (rawMessage: Buffer) => {
      if (rawMessage.length === 0) {
        this.sendResponse(clientSocket, {
          status: "rejected",
          reason: "Empty message.",
        });
        clientSocket.end();
        return;
      }

      const parsedJson = this.parseJson(rawMessage);

      if (parsedJson === null) {
        this.sendResponse(clientSocket, {
          status: "rejected",
          reason: "Received data is not valid JSON.",
        });
        clientSocket.end();
        return;
      }

      if (
        typeof parsedJson !== "object" ||
        parsedJson === null ||
        Array.isArray(parsedJson)
      ) {
        this.sendResponse(clientSocket, {
          status: "rejected",
          reason: "JSON message must be an object.",
        });
        clientSocket.end();
        return;
      }

      const [success, result] = this.formatter.formatMessage(
        parsedJson as Record<string, unknown>
      );

      if (!success) {
        this.sendResponse(clientSocket, {
          status: "rejected",
          reason: result,
        });
        clientSocket.end();
        return;
      }

      if (!(result instanceof LogMessage)) {
        this.sendResponse(clientSocket, {
          status: "rejected",
          reason: "Formatter did not return a LogMessage.",
        });
        clientSocket.end();
        return;
      }

      const logMessage = result;

      const refusalReason = this.formatter.shouldRefuse(logMessage);

      if (refusalReason !== null) {
        this.sendResponse(clientSocket, {
          status: "rejected",
          reason: refusalReason,
        });
        clientSocket.end();
        return;
      }

      this.forwardLog(logMessage);

      this.sendResponse(clientSocket, {
        status: "accepted",
        formattedLog: logMessage.toDict(),
      });

      clientSocket.end();
    });

    clientSocket.on("error", (error) => {
      console.error(`[${this.getName()}] Client socket error:`, error);
    });
  }

  private parseJson(rawMessage: Buffer): unknown | null {
    try {
      const decoded = rawMessage.toString("utf-8").trim();
      return JSON.parse(decoded);
    } catch {
      return null;
    }
  }

  private forwardLog(logMessage: LogMessage): void {
    logMessage.data["_protocol"] = "PORT";
    this.logsManager.addLog(logMessage);
  }

  private sendResponse(clientSocket: Socket, body: Record<string, unknown>): void {
    const response = JSON.stringify(body, null, 2);
    clientSocket.write(response);
  }
}

export function createAdapter(
  config: PortConfig,
  logsManager: LogsManager
): AdapterInterface {
  return new AdapterPort(config, logsManager);
}