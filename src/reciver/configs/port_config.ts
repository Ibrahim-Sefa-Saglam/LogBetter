/**
 * PortConfig
 *
 * Configuration for AdapterPort.
 */

import { BaseAdapterConfig } from "./base_adapter_config";

export class PortConfig extends BaseAdapterConfig {
  public host: string;
  public port: number;
  public bufferSize: number;

  constructor() {
    super();

    this.host = "0.0.0.0";
    this.port = 9000;
    this.bufferSize = 4096;
  }
}