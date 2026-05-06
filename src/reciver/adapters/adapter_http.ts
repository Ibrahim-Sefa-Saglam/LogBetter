/**
 * AdapterHTTP
 *
 * HTTP adapter for receiving logs through POST /log.
 */

import http, { IncomingMessage, Server, ServerResponse } from "http";

import { HTTPConfig } from "../configs/http_config";
import { AdapterInterface } from "../interfaces/AdapterInterface";
import { LogsManager } from "../logs/LogsManager";
import { LogMessage } from "../LogMessage";
import { MessageFormatter } from "../MessageFormatter";

export const CONFIG_MODULE = "http_config";
export const CONFIG_CLASS = "HTTPConfig";

export class AdapterHTTP implements AdapterInterface {
  private config: HTTPConfig;
  private logsManager: LogsManager;
  private formatter: MessageFormatter;
  private server: Server | null;
  private isRunning: boolean;

  constructor(config: HTTPConfig, logsManager: LogsManager) {
    this.config = config;
    this.logsManager = logsManager;
    this.formatter = new MessageFormatter(config);
    this.server = null;
    this.isRunning = false;
  }

  public getName(): string {
    return "AdapterHTTP";
  }

  public start(): void {
    if (this.isRunning) {
      return;
    }

    this.server = http.createServer(
      async (request: IncomingMessage, response: ServerResponse) => {
        if (request.method === "POST") {
          await this.handlePost(request, response);
          return;
        }
        if (request.method === "GET") {
          await this.handleGet(request, response);
          return;
        }
        
        this.sendResponse(response, 405, {
          status: "rejected",
          reason: "Method not allowed. Use POST /log.",
        });
      }
    );

    this.server.listen(this.config.port, this.config.host, () => {
      this.isRunning = true;

      console.log(
        `${this.getName()} started at http://${this.config.host}:${this.config.port}/log`
      );
    });

    this.server.on("error", (error) => {
      console.error(`[${this.getName()}] Server error:`, error);
    });
  }

  public stop(): void {
    this.isRunning = false;

    if (this.server !== null) {
      this.server.close();
      this.server = null;
    }
  }

  private async handlePost(
    request: IncomingMessage,
    response: ServerResponse
  ): Promise<void> {
    if (request.url !== "/log") {
      this.sendResponse(response, 404, {
        status: "rejected",
        reason: "Unknown endpoint. Use POST /log.",
      });
      return;
    }

    const rawBody = await this.readBody(request);

    const parsedJson = this.parseJson(rawBody);

    if (parsedJson === null) {
      this.sendResponse(response, 400, {
        status: "rejected",
        reason: "Request body is not valid JSON.",
      });
      return;
    }

    if (
      typeof parsedJson !== "object" ||
      parsedJson === null ||
      Array.isArray(parsedJson)
    ) {
      this.sendResponse(response, 400, {
        status: "rejected",
        reason: "JSON body must be an object.",
      });
      return;
    }

    const [success, result] = this.formatter.formatMessage(
      parsedJson as Record<string, unknown>
    );

    if (!success) {
      this.sendResponse(response, 400, {
        status: "rejected",
        reason: result,
      });
      return;
    }

    if (!(result instanceof LogMessage)) {
      this.sendResponse(response, 500, {
        status: "rejected",
        reason: "Formatter did not return a LogMessage.",
      });
      return;
    }

    const logMessage = result;

    const refusalReason = this.formatter.shouldRefuse(logMessage);

    if (refusalReason !== null) {
      this.sendResponse(response, 403, {
        status: "rejected",
        reason: refusalReason,
      });
      return;
    }

    this.forwardLog(logMessage);

    this.sendResponse(response, 200, {
      status: "accepted",
      formattedLog: logMessage.toDict(),
    });
  }

private async handleGet(
  request: IncomingMessage,
  response: ServerResponse
): Promise<void> {
  if (!request.url?.startsWith("/test")) {
    this.sendResponse(response, 404, {
      status: "rejected",
      reason: "Use GET /test",
    });
    return;
  }

  const url = new URL(
    request.url,
    `http://${this.config.host}:${this.config.port}`
  );

  // 🔹 Optional query controls (from phone)
  const channel = url.searchParams.get("channel") ?? "Mobile";
  const tag = url.searchParams.get("tag") ?? "PhoneTest";

  const payload: Record<string, unknown> = {
    SenderTag: "HTTPTest",
    LogTag: tag,
    LogID: Date.now(),
    data: {
      channel,
      message: "Triggered from phone",
      device: request.socket.remoteAddress,
      time: new Date().toISOString(),
    },
  };

  const [success, result] = this.formatter.formatMessage(payload);

  if (!success || !(result instanceof LogMessage)) {
    this.sendResponse(response, 500, {
      status: "rejected",
      reason: "Formatting failed",
    });
    return;
  }

  const refusalReason = this.formatter.shouldRefuse(result);
  if (refusalReason !== null) {
    this.sendResponse(response, 403, {
      status: "rejected",
      reason: refusalReason,
    });
    return;
  }

  this.forwardLog(result);

  this.sendResponse(response, 200, {
    status: "accepted",
    generated: true,
    formattedLog: result.toDict(),
  });
}
  private readBody(request: IncomingMessage): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];

      request.on("data", (chunk: Buffer) => {
        chunks.push(chunk);
      });

      request.on("end", () => {
        resolve(Buffer.concat(chunks));
      });

      request.on("error", (error) => {
        reject(error);
      });
    });
  }

  private parseJson(rawBody: Buffer): unknown | null {
    try {
      const decoded = rawBody.toString("utf-8");
      return JSON.parse(decoded);
    } catch {
      return null;
    }
  }

  private forwardLog(logMessage: LogMessage): void {
    logMessage.data["_protocol"] = "HTTP";
    this.logsManager.addLog(logMessage);
  }

  private sendResponse(
    response: ServerResponse,
    statusCode: number,
    body: Record<string, unknown>
  ): void {
    const responseBody = JSON.stringify(body, null, 2);

    response.statusCode = statusCode;
    response.setHeader("Content-Type", "application/json");
    response.setHeader("Content-Length", Buffer.byteLength(responseBody));
    response.end(responseBody);
  }
}

export function createAdapter(
  config: HTTPConfig,
  logsManager: LogsManager
): AdapterInterface {
  return new AdapterHTTP(config, logsManager);
}