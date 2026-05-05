/**
 * LogBetter Receiver - LogMessage Type
 */

export type LogMessageData = Record<string, unknown>;

export class LogMessage {
  public SenderTag: string;
  public LogTag: string;
  public LogID: number;
  public data: LogMessageData;

  constructor(
    SenderTag: string = "UnknownSender",
    LogTag: string = "UnknownLog",
    LogID: number = -1,
    data: LogMessageData = {}
  ) {
    this.SenderTag = SenderTag;
    this.LogTag = LogTag;
    this.LogID = LogID;
    this.data = data;
  }

  public toDict(): {
    SenderTag: string;
    LogTag: string;
    LogID: number;
    data: LogMessageData;
  } {
    return {
      SenderTag: this.SenderTag,
      LogTag: this.LogTag,
      LogID: this.LogID,
      data: this.data,
    };
  }

  public toTerminalString(protocol: string): string {
    return (
      `[${protocol}] ` +
      `Sender=${this.SenderTag} | ` +
      `Tag=${this.LogTag} | ` +
      `ID=${this.LogID} | ` +
      `Data=${JSON.stringify(this.data)}`
    );
  }
}