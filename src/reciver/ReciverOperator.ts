import { AdapterManager } from "./AdapterManager";
import { AdapterWirer } from "./AdapterWirer";
import { AdapterInterface } from "./interfaces/AdapterInterface";
import { LogSubscriber, LogsManager } from "./logs/LogsManager";

export class ReciverOperator {
  public logsManager: LogsManager;

  private adapterManager: AdapterManager;
  private adapterWirer: AdapterWirer;

  private adapters: AdapterInterface[];
  private isWired: boolean;
  private isRunning: boolean;

  constructor() {
    this.logsManager = new LogsManager();
    this.adapterManager = new AdapterManager();
    this.adapterWirer = new AdapterWirer(this.logsManager);

    this.adapters = [];
    this.isWired = false;
    this.isRunning = false;
  }

  /**
   * Discover and create adapters using AdapterWirer.
   *
   * This is separated from startReciver() so the BASE program can decide
   * when to prepare the Receiver and when to start it.
   */
  public wireReciver(): void {
    if (this.isWired) {
      return;
    }

    this.adapters = this.adapterWirer.wireAdapters();

    for (const adapter of this.adapters) {
      this.adapterManager.addAdapter(adapter);
    }

    this.isWired = true;
  }

  /**
   * Start the Receiver content.
   *
   * block=false:
   * Starts adapters and returns immediately.
   * This is the preferred mode when the future BASE program controls
   * the Receiver.
   *
   * block=true:
   * Starts adapters and keeps the process alive.
   * This is useful for testing from main.ts.
   */
  public startReciver(block: boolean = false): void {
    if (this.isRunning) {
      return;
    }

    if (!this.isWired) {
      this.wireReciver();
    }

    this.adapterManager.startAll(block);
    this.isRunning = true;
  }

  /**
   * Stop all Receiver adapters.
   */
  public stopReciver(): void {
    if (!this.isRunning) {
      return;
    }

    this.adapterManager.stopAll();
    this.isRunning = false;
  }

  /**
   * Allow the BASE program or test runner to receive log events.
   */
  public subscribeToLogs(subscriber: LogSubscriber): void {
    this.logsManager.subscribe(subscriber);
  }

  /**
   * Remove a log subscriber.
   */
  public unsubscribeFromLogs(subscriber: LogSubscriber): void {
    this.logsManager.unsubscribe(subscriber);
  }

  /**
   * Return names of wired adapters.
   */
  public getActiveAdapterNames(): string[] {
    return this.adapters.map((adapter) => adapter.getName());
  }

  /**
   * Return how many logs are currently held in LogsManager memory.
   *
   * In normal behavior this should usually be 0, because LogsManager
   * removes logs after emitting them to subscribers.
   */
  public getLogMemorySize(): number {
    return this.logsManager.getMemorySize();
  }

  public isReciverRunning(): boolean {
    return this.isRunning;
  }
}