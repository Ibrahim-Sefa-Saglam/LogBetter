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

  /**
   * Main log receiving logic:
   * 1. Always add to Base channel
   * 2. Find channel that matches logMessage.SenderTag
   * 3. Add to that channel if found
   */
  public receiveLog(logMessage: LogMessage): void {
    // ALWAYS add to Base channel first
    const baseChannel = this.state.channels.get(this.BASE_CHANNEL_ID);
    if (baseChannel !== undefined) {
      this.addLogToChannel(baseChannel, logMessage);
    }

    // Find channel by SenderTag (not data.channel!)
    const targetChannel = this.getChannelBySenderTag(logMessage.SenderTag);
    
    // If channel found and it's not Base, add to it too
    if (targetChannel !== null && targetChannel.id !== this.BASE_CHANNEL_ID) {
      this.addLogToChannel(targetChannel, logMessage);
    }
  }

  /**
   * Create a new channel that filters by SenderTag
   */
  public addChannel(channelName: string): void {
    const trimmedName = channelName.trim();

    if (trimmedName.length === 0) {
      return;
    }

    // Check if channel with this name already exists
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

  /**
   * Add a SerialLog to a channel
   * IMPORTANT: If added to any channel, also add to Base channel
   */
  public addSerialLog(channelId: string, logTag: string): void {
    const channel = this.state.channels.get(channelId);

    if (channel === undefined) {
      return;
    }

    const trimmedLogTag = logTag.trim();

    if (trimmedLogTag.length === 0) {
      return;
    }

    // Add to the requested channel
    if (!channel.serialLogTags.includes(trimmedLogTag)) {
      channel.serialLogTags.push(trimmedLogTag);
    }

    // ALWAYS also add to Base channel (if not already Base)
    if (channelId !== this.BASE_CHANNEL_ID) {
      const baseChannel = this.state.channels.get(this.BASE_CHANNEL_ID);
      if (baseChannel !== undefined && !baseChannel.serialLogTags.includes(trimmedLogTag)) {
        baseChannel.serialLogTags.push(trimmedLogTag);
      }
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

  /**
   * Block a SerialLog in a channel
   * IMPORTANT: If blocked in any channel, also block in Base channel
   */
  public blockSerialLog(channelId: string, logTag: string): void {
    const channel = this.state.channels.get(channelId);

    if (channel === undefined) {
      return;
    }

    // Add to blocked list of this channel
    if (!channel.blockedSerialLogTags.includes(logTag)) {
      channel.blockedSerialLogTags.push(logTag);
    }

    // Remove from serial logs
    channel.serialLogs.delete(logTag);

    // Remove from serial log tags
    channel.serialLogTags = channel.serialLogTags.filter(tag => tag !== logTag);

    // ALWAYS also block in Base channel (if not already Base)
    if (channelId !== this.BASE_CHANNEL_ID) {
      const baseChannel = this.state.channels.get(this.BASE_CHANNEL_ID);
      if (baseChannel !== undefined) {
        if (!baseChannel.blockedSerialLogTags.includes(logTag)) {
          baseChannel.blockedSerialLogTags.push(logTag);
        }
        baseChannel.serialLogs.delete(logTag);
        baseChannel.serialLogTags = baseChannel.serialLogTags.filter(tag => tag !== logTag);
      }
    }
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

  // ═══════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════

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

  /**
   * Add a log to a specific channel
   * Logic:
   * 1. If blocked → ignore
   * 2. If LogTag matches serialLogTags → update serial log
   * 3. Otherwise → add as distinct log
   */
  private addLogToChannel(
    channel: VisualizerChannel,
    logMessage: LogMessage
  ): void {
    // Check if blocked
    if (channel.blockedSerialLogTags.includes(logMessage.LogTag)) {
      return;
    }

    // Check if it's a SerialLog
    if (channel.serialLogTags.includes(logMessage.LogTag)) {
      channel.serialLogs.set(logMessage.LogTag, {
        logTag: logMessage.LogTag,
        lastUpdatedAt: new Date(),
        message: logMessage,
      });
      return;
    }

    // Otherwise, add as DistinctLog
    const distinctEntry: DistinctLogEntry = {
      id: crypto.randomUUID(),
      receivedAt: new Date(),
      message: logMessage,
    };

    channel.distinctLogs.unshift(distinctEntry);
  }

  /**
   * Find channel by SenderTag
   * Channel name === SenderTag filter
   */
  private getChannelBySenderTag(senderTag: string): VisualizerChannel | null {
    for (const channel of this.state.channels.values()) {
      // Skip Base channel (it accepts everything)
      if (channel.id === this.BASE_CHANNEL_ID) {
        continue;
      }

      // Channel name is the SenderTag filter
      if (channel.name === senderTag) {
        return channel;
      }
    }

    return null;
  }

  /**
   * Find channel by name
   */
  private getChannelByName(channelName: string): VisualizerChannel | null {
    for (const channel of this.state.channels.values()) {
      if (channel.name === channelName) {
        return channel;
      }
    }

    return null;
  }
}