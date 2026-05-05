/**
 * BaseAdapterConfig
 *
 * Shared configuration fields for all adapters.
 */
export class BaseAdapterConfig {
  public enabled: boolean;
  public strictMode: boolean;
  public refuseUnknownSenders: boolean;
  public allowedSenders: string[];

  constructor() {
    this.enabled = true;
    this.strictMode = false;
    this.refuseUnknownSenders = false;
    this.allowedSenders = [];
  }
}