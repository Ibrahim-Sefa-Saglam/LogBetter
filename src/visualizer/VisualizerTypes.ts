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

export type VisualizerChannel = {
  id: string;
  name: string;

  serialLogTags: string[];
  blockedSerialLogTags: string[];

  distinctLogs: DistinctLogEntry[];
  serialLogs: Map<string, SerialLogEntry>;
};

export type VisualizerState = {
  channels: Map<string, VisualizerChannel>;
  selectedChannelId: string;
};