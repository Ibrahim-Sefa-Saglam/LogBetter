import { LogMessage } from "../reciver/LogMessage";
import {
  DistinctLogEntry,
  SerialLogEntry,
  VisualizerChannel,
  VisualizerState,
} from "./VisualizerTypes";
import { SerializableVisualizerState } from "./VisualizerSerializableTypes";

export class VisualizerOperator {
  private readonly BASE_CHANNEL_ID = "base";
  private readonly BASE_CHANNEL_NAME = "Base Channel";

  private state: VisualizerState;

  constructor() {
    const baseChannel = this.createChannel(
      this.BASE_CHANNEL_ID,
      this.BASE_CHANNEL_NAME
    );

    this.state = {
      channels: new Map([[baseChannel.id, baseChannel]]),
      selectedChannelId: baseChannel.id,
    };
  }

  public informLog(logMessage: LogMessage): void {
    this.receiveLog(logMessage);
  }

  public receiveLog(logMessage: LogMessage): void {
    const baseChannel = this.state.channels.get(this.BASE_CHANNEL_ID);

    if (baseChannel !== undefined) {
      this.addLogToChannel(baseChannel, logMessage);
    }

    const targetChannelName = this.getTargetChannelName(logMessage);

    if (targetChannelName === null) {
      return;
    }

    const targetChannel = this.getChannelByName(targetChannelName);

    if (targetChannel === null) {
      return;
    }

    if (targetChannel.id === this.BASE_CHANNEL_ID) {
      return;
    }

    this.addLogToChannel(targetChannel, logMessage);
  }

  public addChannel(channelName: string): void {
    const trimmedName = channelName.trim();

    if (trimmedName.length === 0) {
      return;
    }

    if (this.getChannelByName(trimmedName) !== null) {
      return;
    }

    const channel = this.createChannel(crypto.randomUUID(), trimmedName);
    this.state.channels.set(channel.id, channel);
  }

  public deleteChannel(channelId: string): void {
    if (channelId === this.BASE_CHANNEL_ID) {
      return;
    }

    this.state.channels.delete(channelId);

    if (this.state.selectedChannelId === channelId) {
      this.state.selectedChannelId = this.BASE_CHANNEL_ID;
    }
  }

  public selectChannel(channelId: string): void {
    if (!this.state.channels.has(channelId)) {
      return;
    }

    this.state.selectedChannelId = channelId;
  }

  public addSerialLog(channelId: string, logTag: string): void {
    const channel = this.state.channels.get(channelId);

    if (channel === undefined) {
      return;
    }

    const trimmedLogTag = logTag.trim();

    if (trimmedLogTag.length === 0) {
      return;
    }

    if (!channel.serialLogTags.includes(trimmedLogTag)) {
      channel.serialLogTags.push(trimmedLogTag);
    }
  }

  public deleteDistinctLog(channelId: string, logEntryId: string): void {
    const channel = this.state.channels.get(channelId);

    if (channel === undefined) {
      return;
    }

    channel.distinctLogs = channel.distinctLogs.filter(
      (entry) => entry.id !== logEntryId
    );
  }

  public blockSerialLog(channelId: string, logTag: string): void {
    const channel = this.state.channels.get(channelId);

    if (channel === undefined) {
      return;
    }

    if (!channel.blockedSerialLogTags.includes(logTag)) {
      channel.blockedSerialLogTags.push(logTag);
    }

    channel.serialLogs.delete(logTag);
  }

  public getState(): VisualizerState {
    return this.state;
  }

  public getChannels(): VisualizerChannel[] {
    return Array.from(this.state.channels.values());
  }

  public getSelectedChannel(): VisualizerChannel | null {
    return this.state.channels.get(this.state.selectedChannelId) ?? null;
  }

  public printState(): void {
    console.log("\n========== Visualizer STATE ==========");

    for (const channel of this.state.channels.values()) {
      console.log(`\nChannel: ${channel.name}`);
      console.log(`Distinct Logs: ${channel.distinctLogs.length}`);
      console.log(`Serial Logs: ${channel.serialLogs.size}`);
      console.log(`Blocked Serial Logs: ${channel.blockedSerialLogTags.length}`);
    }

    console.log("\n======================================");
  }

  public getSerializableState(): SerializableVisualizerState {
    return {
      selectedChannelId: this.state.selectedChannelId,
      channels: Array.from(this.state.channels.values()).map((channel) => {
        return {
          id: channel.id,
          name: channel.name,
          serialLogTags: [...channel.serialLogTags],
          blockedSerialLogTags: [...channel.blockedSerialLogTags],
          distinctLogs: channel.distinctLogs.map((entry) => {
            return {
              id: entry.id,
              receivedAt: entry.receivedAt.toISOString(),
              message: entry.message,
            };
          }),
          serialLogs: Array.from(channel.serialLogs.values()).map((entry) => {
            return {
              logTag: entry.logTag,
              lastUpdatedAt: entry.lastUpdatedAt.toISOString(),
              message: entry.message,
            };
          }),
        };
      }),
    };
  }
  private createChannel(id: string, name: string): VisualizerChannel {
    return {
      id,
      name,
      serialLogTags: [],
      blockedSerialLogTags: [],
      distinctLogs: [],
      serialLogs: new Map<string, SerialLogEntry>(),
    };
  }

  private addLogToChannel(
    channel: VisualizerChannel,
    logMessage: LogMessage
  ): void {
    if (channel.blockedSerialLogTags.includes(logMessage.LogTag)) {
      return;
    }

    if (channel.serialLogTags.includes(logMessage.LogTag)) {
      channel.serialLogs.set(logMessage.LogTag, {
        logTag: logMessage.LogTag,
        lastUpdatedAt: new Date(),
        message: logMessage,
      });

      return;
    }

    const distinctEntry: DistinctLogEntry = {
      id: crypto.randomUUID(),
      receivedAt: new Date(),
      message: logMessage,
    };

    channel.distinctLogs.unshift(distinctEntry);
  }

  private getTargetChannelName(logMessage: LogMessage): string | null {
    const channelValue = logMessage.data["channel"];

    if (typeof channelValue !== "string") {
      return null;
    }

    const trimmedChannel = channelValue.trim();

    if (trimmedChannel.length === 0) {
      return null;
    }

    return trimmedChannel;
  }

  private getChannelByName(channelName: string): VisualizerChannel | null {
    for (const channel of this.state.channels.values()) {
      if (channel.name === channelName) {
        return channel;
      }
    }

    return null;
  }
}