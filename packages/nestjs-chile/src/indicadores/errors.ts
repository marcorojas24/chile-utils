export type IndicadoresErrorCode =
  /** DNS, connection or TLS failure. */
  | 'NETWORK'
  /** No response within `timeoutMs`. */
  | 'TIMEOUT'
  /** The API rejected the credentials. */
  | 'AUTH'
  /** Any other non-success HTTP status. */
  | 'HTTP'
  /** The payload did not have the documented shape. */
  | 'INVALID_RESPONSE'
  /** `getOrThrow` and friends: the source has no value for that date. */
  | 'NOT_FOUND';

/** Error raised by {@link IndicadoresService} and the built-in providers. */
export class IndicadoresError extends Error {
  override readonly name = 'IndicadoresError';

  constructor(
    readonly code: IndicadoresErrorCode,
    message: string,
    readonly provider: string,
    readonly status?: number,
    options?: { cause?: unknown },
  ) {
    super(message, options);
  }
}
