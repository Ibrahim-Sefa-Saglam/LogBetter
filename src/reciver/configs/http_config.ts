/**
 * HTTPConfig
 *
 * Configuration for AdapterHTTP.
 */

import { BaseAdapterConfig } from "./base_adapter_config";


export class HTTPConfig extends BaseAdapterConfig {
  public host: string;
  public port: number;

  constructor() {
    super();

    this.host = "0.0.0.0";
    this.port = 8000;
  }
}