import { AdapterInterface } from "./interfaces/AdapterInterface";

/**
 * LogBetter Receiver - AdapterManager
 *
 * AdapterManager receives already-created adapter objects and starts/stops them.
 * It does not know about HTTP, TCP, WebSocket, or any specific adapter type.
 */
export class AdapterManager {
  private adapters: AdapterInterface[];
  private isRunning: boolean;
  private keepAliveTimer: NodeJS.Timeout | null;

  constructor() {
    this.adapters = [];
    this.isRunning = false;
    this.keepAliveTimer = null;
  }

  public addAdapter(adapter: AdapterInterface): void {
    if (!this.adapters.includes(adapter)) {
      this.adapters.push(adapter);
    }
  }

  /**
   * Start all added adapters.
   *
   * block=false:
   * Start adapters and return immediately.
   *
   * block=true:
   * Start adapters and keep the current process alive until CTRL+C.
   * This is useful for standalone testing.
   */
  public startAll(block: boolean = false): void {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;

    console.log("AdapterManager is starting wired adapters...\n");

    if (this.adapters.length === 0) {
      console.log("No adapters were wired. Nothing to start.");
      return;
    }

    for (const adapter of this.adapters) {
      this.startAdapter(adapter);
    }

    console.log("\nAll wired adapters are running.");

    if (block) {
      console.log("Press CTRL+C to stop the Receiver.\n");
      this.waitUntilStopped();
    }
  }

  private startAdapter(adapter: AdapterInterface): void {
    try {
      adapter.start();
    } catch (error) {
      console.error(
        `[AdapterManager] Could not start ${adapter.getName()}:`,
        error
      );
    }
  }

  private waitUntilStopped(): void {
    if (this.keepAliveTimer !== null) {
      return;
    }

    process.on("SIGINT", () => {
      console.log("\nStopping LogBetter Receiver...");
      this.stopAll();
      process.exit(0);
    });

    this.keepAliveTimer = setInterval(() => {
      // Keeps the Node.js process alive while Receiver is running.
    }, 500);
  }

  public stopAll(): void {
    this.isRunning = false;

    if (this.keepAliveTimer !== null) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }

    for (const adapter of this.adapters) {
      try {
        adapter.stop();
      } catch (error) {
        console.error(
          `[AdapterManager] Could not stop ${adapter.getName()}:`,
          error
        );
      }
    }

    console.log("All adapters stopped.");
  }
}