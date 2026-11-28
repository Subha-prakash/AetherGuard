/**
 * Shared typed HTTP client helpers with AbortSignal support and standardized error handling.
 */

export interface RequestOptions {
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

/**
 * Sends a GET request and parses a typed JSON response.
 */
export async function getJson<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const response = await fetch(url, {
    method: 'GET',
    headers: options.headers,
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) for ${url}`);
  }

  return (await response.json()) as T;
}

/**
 * Sends a JSON POST request and parses a typed JSON response.
 */
export async function postJson<TResponse, TBody = unknown>(
  url: string,
  body: TBody,
  options: RequestOptions = {}
): Promise<TResponse> {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    body: JSON.stringify(body),
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) for ${url}`);
  }

  return (await response.json()) as TResponse;
}
