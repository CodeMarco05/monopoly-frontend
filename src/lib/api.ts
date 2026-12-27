import { dropSession, getToken } from "./auth";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T = void>(
  path: string,
  { method = "GET", body }: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = await getToken();
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // The browser does not say whether the server is down or CORS blocked it.
    throw new ApiError(
      0,
      `No answer from ${API_URL}. Check that it is running and that its CORS_ORIGINS includes ${window.location.origin}`,
    );
  }
  if (!res.ok) {
    if (res.status === 401) await dropSession(); // back to the login screen
    // Unknown paths answer with plain text instead of JSON.
    const data = await res.json().catch(() => null);
    throw new ApiError(res.status, data?.error ?? res.statusText);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}
