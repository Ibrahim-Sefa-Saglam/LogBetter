/**
 * LogBetter Receiver - LogsManager
 *
 * Temporary in-memory log bridge and event emitter.
 */

import { LogMessage } from "../LogMessage";


export type LogSubscriber = (logMessage: LogMessage) => void;

export class LogsManager {
  private logs: LogMessage[];
  private subscribers: LogSubscriber[];
  private isEmitting: boolean;

  constructor() {
    this.logs = [];
    this.subscribers = [];
    this.isEmitting = false;
  }

  public subscribe(subscriber: LogSubscriber): void {
    console.log(`[LogsManager] New subscriber added: ${subscriber.name || "anonymous"}`);

    if (!this.subscribers.includes(subscriber)) {
      this.subscribers.push(subscriber);
    }
  }

  public unsubscribe(subscriber: LogSubscriber): void {
    this.subscribers = this.subscribers.filter(
      (currentSubscriber) => currentSubscriber !== subscriber
    );
  }

  public addLog(logMessage: LogMessage): void {
    this.logs.push(logMessage);
    this.emitLatestLog();
  }

  private emitLatestLog(): void {
    if (this.isEmitting) {
      return;
    }

    this.isEmitting = true;

    try {
      while (this.logs.length > 0) {
        const logMessage = this.logs[0];
        const subscribersSnapshot = [...this.subscribers];

        for (const subscriber of subscribersSnapshot) {
          try {
            subscriber(logMessage);
          } catch (error) {
            console.error("[LogsManager] Subscriber error:", error);
          }
        }

        if (this.logs[0] === logMessage) {
          this.logs.shift();
        }
      }
    } finally {
      this.isEmitting = false;
    }
  }

  public getMemorySize(): number {
    return this.logs.length;
  }

  public subscriberCount(): number {
    return this.subscribers.length;
  }

  public clear(): void {
    this.logs = [];
  }
}