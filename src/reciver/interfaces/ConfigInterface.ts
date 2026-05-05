/**
 * ConfigInterface
 *
 * Every adapter config should provide these shared configuration fields.
 */
export interface ConfigInterface {
  enabled: boolean;
  strictMode: boolean;
  refuseUnknownSenders: boolean;
  allowedSenders: string[];
}