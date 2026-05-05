/**
 * LogBetter Receiver - Shared Message Formatting Logic
 */

import { ConfigInterface } from "./interfaces/ConfigInterface";
import { LogMessage } from "./LogMessage";

const KNOWN_FIELDS = new Set(["SenderTag", "LogTag", "LogID", "data"]);

export class MessageFormatter {
  private config: ConfigInterface;

  constructor(config: ConfigInterface) {
    this.config = config;
  }

  public formatMessage(
    message: Record<string, unknown>
  ): [boolean, LogMessage | string] {
    if (this.config.strictMode) {
      const missing = this.getMissingRequiredFields(message);

      if (missing.length > 0) {
        return [false, `Missing required field(s): ${missing.join(", ")}`];
      }
    }

    const typeError = this.checkFieldTypes(message);

    if (typeError !== null) {
      return [false, typeError];
    }

    const formatted = new LogMessage();

    if ("SenderTag" in message) {
      formatted.SenderTag = message.SenderTag as string;
    }

    if ("LogTag" in message) {
      formatted.LogTag = message.LogTag as string;
    }

    if ("LogID" in message) {
      formatted.LogID = message.LogID as number;
    }

    if ("data" in message) {
      Object.assign(formatted.data, message.data as Record<string, unknown>);
    }

    for (const [key, value] of Object.entries(message)) {
      if (!KNOWN_FIELDS.has(key)) {
        formatted.data[key] = value;
      }
    }

    return [true, formatted];
  }

  public getMissingRequiredFields(message: Record<string, unknown>): string[] {
    const requiredFields = ["SenderTag", "LogTag", "LogID"];

    return requiredFields.filter((field) => !(field in message));
  }

  public checkFieldTypes(message: Record<string, unknown>): string | null {
    if ("SenderTag" in message && typeof message.SenderTag !== "string") {
      return "SenderTag must be a string.";
    }

    if ("LogTag" in message && typeof message.LogTag !== "string") {
      return "LogTag must be a string.";
    }

    if (
      "LogID" in message &&
      (typeof message.LogID !== "number" || !Number.isInteger(message.LogID))
    ) {
      return "LogID must be an integer.";
    }

    if (
      "data" in message &&
      (typeof message.data !== "object" ||
        message.data === null ||
        Array.isArray(message.data))
    ) {
      return "data must be a JSON object.";
    }

    return null;
  }

  public shouldRefuse(logMessage: LogMessage): string | null {
    if (this.config.refuseUnknownSenders) {
      if (!this.config.allowedSenders.includes(logMessage.SenderTag)) {
        return `Sender '${logMessage.SenderTag}' is not allowed.`;
      }
    }

    return null;
  }
}