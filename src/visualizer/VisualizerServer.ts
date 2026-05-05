/**
 * VisualizerServer
 *
 * Local HTTP server for displaying the Visualizer state in a browser.
 *
 * Important:
 * This server does not receive logs from Reciver.
 * ReciverOperator sends logs directly to VisualizerOperator through subscription.
 *
 * This server only exposes the already-classified Visualizer state to the browser.
 */

import fs from "fs";
import http, { IncomingMessage, Server, ServerResponse } from "http";
import path from "path";

import { VisualizerOperator } from "./VisualizerOperator";

export class VisualizerServer {
  private visualizer: VisualizerOperator;
  private server: Server | null;
  private host: string;
  private port: number;

  constructor(
    visualizer: VisualizerOperator,
    host: string = "127.0.0.1",
    port: number = 7000
  ) {
    this.visualizer = visualizer;
    this.server = null;
    this.host = host;
    this.port = port;
  }

  public start(): void {
    if (this.server !== null) {
      return;
    }

    this.server = http.createServer(
      async (request: IncomingMessage, response: ServerResponse) => {
        await this.handleRequest(request, response);
      }
    );

    this.server.listen(this.port, this.host, () => {
      console.log(
        `VisualizerServer started at http://${this.host}:${this.port}`
      );
    });

    this.server.on("error", (error) => {
      console.error("[VisualizerServer] Server error:", error);
    });
  }

  public stop(): void {
    if (this.server === null) {
      return;
    }

    this.server.close();
    this.server = null;
  }

  private async handleRequest(
    request: IncomingMessage,
    response: ServerResponse
  ): Promise<void> {
    const method = request.method ?? "GET";
    const url = request.url ?? "/";

    if (method === "GET" && url === "/") {
      this.serveViewerFile(response, "index.html", "text/html");
      return;
    }

    if (method === "GET" && url === "/viewer.css") {
      this.serveViewerFile(response, "viewer.css", "text/css");
      return;
    }

    if (method === "GET" && url === "/viewer.js") {
      this.serveViewerFile(response, "viewer.js", "application/javascript");
      return;
    }

    if (method === "GET" && url === "/state") {
      this.sendJson(response, 200, this.visualizer.getSerializableState());
      return;
    }

    if (method === "POST" && url === "/channels") {
      const body = await this.readJsonBody(request);

      if (body === null || typeof body.name !== "string") {
        this.sendJson(response, 400, {
          status: "rejected",
          reason: "Body must contain string field: name",
        });
        return;
      }

      this.visualizer.addChannel(body.name);

      this.sendJson(response, 200, {
        status: "accepted",
      });
      return;
    }

    if (method === "DELETE" && url === "/channels") {
      const body = await this.readJsonBody(request);

      if (body === null || typeof body.channelId !== "string") {
        this.sendJson(response, 400, {
          status: "rejected",
          reason: "Body must contain string field: channelId",
        });
        return;
      }

      this.visualizer.deleteChannel(body.channelId);

      this.sendJson(response, 200, {
        status: "accepted",
      });
      return;
    }

    if (method === "POST" && url === "/serial-logs") {
      const body = await this.readJsonBody(request);

      if (
        body === null ||
        typeof body.channelId !== "string" ||
        typeof body.logTag !== "string"
      ) {
        this.sendJson(response, 400, {
          status: "rejected",
          reason: "Body must contain string fields: channelId, logTag",
        });
        return;
      }

      this.visualizer.addSerialLog(body.channelId, body.logTag);

      this.sendJson(response, 200, {
        status: "accepted",
      });
      return;
    }

    if (method === "POST" && url === "/block-serial-log") {
      const body = await this.readJsonBody(request);

      if (
        body === null ||
        typeof body.channelId !== "string" ||
        typeof body.logTag !== "string"
      ) {
        this.sendJson(response, 400, {
          status: "rejected",
          reason: "Body must contain string fields: channelId, logTag",
        });
        return;
      }

      this.visualizer.blockSerialLog(body.channelId, body.logTag);

      this.sendJson(response, 200, {
        status: "accepted",
      });
      return;
    }

    if (method === "DELETE" && url === "/distinct-log") {
      const body = await this.readJsonBody(request);

      if (
        body === null ||
        typeof body.channelId !== "string" ||
        typeof body.logEntryId !== "string"
      ) {
        this.sendJson(response, 400, {
          status: "rejected",
          reason: "Body must contain string fields: channelId, logEntryId",
        });
        return;
      }

      this.visualizer.deleteDistinctLog(body.channelId, body.logEntryId);

      this.sendJson(response, 200, {
        status: "accepted",
      });
      return;
    }

    this.sendJson(response, 404, {
      status: "rejected",
      reason: "Route not found.",
    });
  }

  private serveViewerFile(
    response: ServerResponse,
    fileName: string,
    contentType: string
  ): void {
    const filePath = path.join(__dirname, "viewer", fileName);

    if (!fs.existsSync(filePath)) {
      this.sendJson(response, 404, {
        status: "rejected",
        reason: `Viewer file not found: ${fileName}`,
      });
      return;
    }

    const content = fs.readFileSync(filePath);

    response.statusCode = 200;
    response.setHeader("Content-Type", contentType);
    response.setHeader("Content-Length", content.length);
    response.end(content);
  }

  private readJsonBody(
    request: IncomingMessage
  ): Promise<Record<string, unknown> | null> {
    return new Promise((resolve) => {
      const chunks: Buffer[] = [];

      request.on("data", (chunk: Buffer) => {
        chunks.push(chunk);
      });

      request.on("end", () => {
        try {
          const rawBody = Buffer.concat(chunks).toString("utf-8");

          if (rawBody.trim().length === 0) {
            resolve({});
            return;
          }

          const parsed = JSON.parse(rawBody);

          if (
            typeof parsed !== "object" ||
            parsed === null ||
            Array.isArray(parsed)
          ) {
            resolve(null);
            return;
          }

          resolve(parsed as Record<string, unknown>);
        } catch {
          resolve(null);
        }
      });

      request.on("error", () => {
        resolve(null);
      });
    });
  }

  private sendJson(
    response: ServerResponse,
    statusCode: number,
    body: unknown
  ): void {
    const responseBody = JSON.stringify(body, null, 2);

    response.statusCode = statusCode;
    response.setHeader("Content-Type", "application/json");
    response.setHeader("Content-Length", Buffer.byteLength(responseBody));
    response.end(responseBody);
  }
}