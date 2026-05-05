import { LogMessage } from "../reciver/LogMessage";

export type SerializableDistinctLogEntry = {
  id: string;
  receivedAt: string;
  message: LogMessage;
};

export type SerializableSerialLogEntry = {
  logTag: string;
  lastUpdatedAt: string;
  message: LogMessage;
};

export type SerializableVisualizerChannel = {
  id: string;
  name: string;

  serialLogTags: string[];
  blockedSerialLogTags: string[];

  distinctLogs: SerializableDistinctLogEntry[];
  serialLogs: SerializableSerialLogEntry[];
};

export type SerializableVisualizerState = {
  selectedChannelId: string;
  channels: SerializableVisualizerChannel[];
};