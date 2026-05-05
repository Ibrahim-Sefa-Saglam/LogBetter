/**
 * AdapterInterface
 *
 * Every adapter must follow this interface.
 */
export interface AdapterInterface {
  start(): void;
  stop(): void;
  getName(): string;
}