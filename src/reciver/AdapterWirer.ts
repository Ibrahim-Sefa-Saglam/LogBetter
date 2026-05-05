/**
 * LogBetter Receiver - AdapterWirer
 *
 * AdapterWirer dynamically wires adapters into the Receiver system.
 *
 * Adapter module contract:
 * Every adapter file must:
 * - be inside adapters/
 * - be named adapter_*.ts
 * - export CONFIG_MODULE
 * - export CONFIG_CLASS
 * - export createAdapter(config, logsManager)
 * - return an object following AdapterInterface
 */

import fs from "fs";
import path from "path";

import { AdapterInterface } from "./interfaces/AdapterInterface";
import { LogsManager } from "./logs/LogsManager";

type AdapterModule = {
  CONFIG_MODULE?: unknown;
  CONFIG_CLASS?: unknown;
  createAdapter?: unknown;
};

type ConfigConstructor = new () => {
  enabled?: boolean;
};

export class AdapterWirer {
  private logsManager: LogsManager;
  private adaptersFolderName: string;
  private configsFolderName: string;

  constructor(
    logsManager: LogsManager,
    adaptersFolderName: string = "adapters",
    configsFolderName: string = "configs"
  ) {
    this.logsManager = logsManager;
    this.adaptersFolderName = adaptersFolderName;
    this.configsFolderName = configsFolderName;
  }

  public wireAdapters(): AdapterInterface[] {
    const wiredAdapters: AdapterInterface[] = [];

    const adapterFiles = this.findAdapterFiles();

    console.log("AdapterWirer scanning adapters folder...");

    for (const adapterFile of adapterFiles) {
      try {
        const adapter = this.wireSingleAdapter(adapterFile);

        if (adapter !== null) {
          wiredAdapters.push(adapter);
        }
      } catch (error) {
        console.error(
          `[AdapterWirer] Failed to wire ${path.basename(adapterFile)}:`,
          error
        );
      }
    }

    console.log(`AdapterWirer wired ${wiredAdapters.length} adapter(s).`);
    return wiredAdapters;
  }

  private findAdapterFiles(): string[] {
    const adaptersPath = path.join(__dirname, this.adaptersFolderName);

    if (!fs.existsSync(adaptersPath)) {
      throw new Error(`Adapters folder not found: ${adaptersPath}`);
    }

    return fs
      .readdirSync(adaptersPath)
      .filter((fileName) => {
        return (
          fileName.startsWith("adapter_") &&
          (fileName.endsWith(".ts") || fileName.endsWith(".js")) &&
          !fileName.endsWith(".d.ts")
        );
      })
      .sort()
      .map((fileName) => path.join(adaptersPath, fileName));
  }

  private wireSingleAdapter(adapterFile: string): AdapterInterface | null {
    const adapterModulePath = adapterFile;

    console.log(`adapter_module_path = ${adapterModulePath}`);

    const adapterModule = require(adapterModulePath) as AdapterModule;

    const configModuleName = this.readRequiredString(
      adapterModule,
      "CONFIG_MODULE",
      adapterModulePath
    );

    const configClassName = this.readRequiredString(
      adapterModule,
      "CONFIG_CLASS",
      adapterModulePath
    );

    const fullConfigModulePath = path.join(
      __dirname,
      this.configsFolderName,
      configModuleName
    );

    const configModule = require(fullConfigModulePath) as Record<string, unknown>;
    const ConfigClass = configModule[configClassName] as ConfigConstructor;

    if (typeof ConfigClass !== "function") {
      throw new Error(
        `${fullConfigModulePath} must export class ${configClassName}.`
      );
    }

    const config = new ConfigClass();

    if (config.enabled === false) {
      return null;
    }

    if (typeof adapterModule.createAdapter !== "function") {
      throw new Error(
        `${adapterModulePath} must export createAdapter(config, logsManager).`
      );
    }

    const adapter = adapterModule.createAdapter(config, this.logsManager);

    if (!this.isAdapterInterface(adapter)) {
      throw new Error(
        `${adapterModulePath}.createAdapter() must return AdapterInterface.`
      );
    }

    return adapter;
  }

  private readRequiredString(
    module: AdapterModule,
    variableName: "CONFIG_MODULE" | "CONFIG_CLASS",
    moduleName: string
  ): string {
    const value = module[variableName];

    if (typeof value !== "string" || value.length === 0) {
      throw new Error(`${moduleName} must export string variable ${variableName}.`);
    }

    return value;
  }

  private isAdapterInterface(value: unknown): value is AdapterInterface {
    if (typeof value !== "object" || value === null) {
      return false;
    }

    const possibleAdapter = value as Partial<AdapterInterface>;

    return (
      typeof possibleAdapter.start === "function" &&
      typeof possibleAdapter.stop === "function" &&
      typeof possibleAdapter.getName === "function"
    );
  }
}