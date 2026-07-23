export interface StorageDriver {
  /** Write `body` at `key`, creating parent dirs/prefixes as needed. */
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  /** Idempotent — deleting a missing key is a no-op. */
  delete(key: string): Promise<void>;
  /** Absolute public URL for `key`. */
  getUrl(key: string): string;
}
