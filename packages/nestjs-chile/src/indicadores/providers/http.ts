import { IndicadoresError } from '../errors.js';
import type { FetchLike, HttpProviderOptions } from '../types.js';

export const DEFAULT_TIMEOUT_MS = 10_000;

export interface HttpResult {
  readonly status: number;
  readonly ok: boolean;
  readonly body: string;
}

/**
 * GET `url` with a timeout and map transport failures to {@link IndicadoresError}.
 * `safeUrl` is the URL as it may appear in messages (credentials removed).
 * @internal
 */
export async function httpGet(
  url: string,
  safeUrl: string,
  options: HttpProviderOptions,
  provider: string,
): Promise<HttpResult> {
  const fetchImpl: FetchLike = options.fetch ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  try {
    const response = await fetchImpl(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { accept: 'application/json, application/xml;q=0.9, */*;q=0.1' },
    });
    return { status: response.status, ok: response.ok, body: await response.text() };
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'TimeoutError') {
      throw new IndicadoresError(
        'TIMEOUT',
        `${provider}: no response after ${timeoutMs} ms (${safeUrl})`,
        provider,
        undefined,
        { cause },
      );
    }
    throw new IndicadoresError(
      'NETWORK',
      `${provider}: request failed (${safeUrl})`,
      provider,
      undefined,
      {
        cause,
      },
    );
  }
}

/** Removes a trailing slash so paths can be appended with `/`. @internal */
export function trimBaseUrl(url: string): string {
  return url.endsWith('/') ? url.slice(0, -1) : url;
}
