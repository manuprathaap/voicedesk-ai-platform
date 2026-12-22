export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(status: number, detail: unknown, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

type ApiOptions = Omit<RequestInit, "body"> & { body?: unknown; skipAuthRedirect?: boolean };

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { body, skipAuthRedirect, headers, ...requestOptions } = options;
  const response = await fetch(`${API_URL}${path}`, {
    ...requestOptions,
    credentials: "include",
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 204) return undefined as T;
  const contentType = response.headers.get("content-type") ?? "";
  const result: unknown = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const detail =
      typeof result === "object" && result !== null && "detail" in result
        ? (result as { detail: unknown }).detail
        : result;
    const message = describeError(detail, response.status);
    if (response.status === 401 && !skipAuthRedirect && typeof window !== "undefined") {
      if (!window.location.pathname.startsWith("/login") && !window.location.pathname.startsWith("/register")) {
        window.dispatchEvent(new CustomEvent("voicedesk:unauthorized"));
      }
    }
    if (response.status === 403 && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("voicedesk:forbidden", { detail: message }));
    }
    throw new ApiError(response.status, detail, message);
  }

  return result as T;
}

export function listQuery(limit: number, offset: number): string {
  return `?limit=${limit}&offset=${offset}`;
}

function describeError(detail: unknown, status: number): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const messages = detail.map((entry) => {
      if (typeof entry !== "object" || entry === null || !("msg" in entry)) return null;
      const location = "loc" in entry && Array.isArray(entry.loc) ? entry.loc.slice(1).join(".") : "";
      return `${location ? `${location}: ` : ""}${String(entry.msg)}`;
    }).filter(Boolean);
    if (messages.length) return messages.join("; ");
  }
  return `Request failed (${status})`;
}
