const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";
const API_ORIGIN = new URL(API_BASE).origin;

export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]>;

  constructor(status: number, message: string, errors: Record<string, string[]> = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : null;
}

async function ensureCsrfCookie(): Promise<void> {
  await fetch(`${API_ORIGIN}/sanctum/csrf-cookie`, { credentials: "include" });
}

type Options = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
};

/** Private evidence is only reachable through the signed-in session. */
export function evidenceUrl(id: string, download = false): string {
  return `${API_BASE}/evidence/${id}/file${download ? "?download=1" : ""}`;
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const method = options.method ?? "GET";
  const headers: Record<string, string> = { Accept: "application/json", ...options.headers };
  const isForm = typeof FormData !== "undefined" && options.body instanceof FormData;

  if (options.body !== undefined && !isForm) headers["Content-Type"] = "application/json";

  if (method !== "GET") {
    if (!readCookie("XSRF-TOKEN")) await ensureCsrfCookie();
    const token = readCookie("XSRF-TOKEN");
    if (token) headers["X-XSRF-TOKEN"] = token;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    credentials: "include",
    body:
      options.body === undefined
        ? undefined
        : isForm
          ? (options.body as FormData)
          : JSON.stringify(options.body),
  });

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fallback = res.status === 413 ? "That file is too large." : "Request failed";
    throw new ApiError(res.status, data.message ?? fallback, data.errors ?? {});
  }
  return data as T;
}

export function describeError(err: unknown): {
  fieldErrors: Record<string, string[]>;
  message: string | null;
} {
  if (err instanceof ApiError) {
    const hasFields = Object.keys(err.errors).length > 0;
    return { fieldErrors: err.errors, message: hasFields ? null : err.message };
  }
  return { fieldErrors: {}, message: "Could not reach the server. Check your connection." };
}