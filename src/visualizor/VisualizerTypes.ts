import { LogMessage } from "../reciver/LogMessage";

export type DistinctLogEntry = {
  id: string;
  receivedAt: Date;
  message: LogMessage;
};

export type SerialLogEntry = {
  logTag: string;
  lastUpdatedAt: Date;
  message: LogMessage;
};

export type VisualizorChannel = {
  id: string;
  name: string;

  serialLogTags: string[];
  blockedSerialLogTags: string[];

  distinctLogs: DistinctLogEntry[];
  serialLogs: Map<string, SerialLogEntry>;
};

export type VisualizorState = {
  channels: Map<string, VisualizorChannel>;
  selectedChannelId: string;
};