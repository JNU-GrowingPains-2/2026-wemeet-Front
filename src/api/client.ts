// fetch 래퍼. 토큰 보관, ApiError 변환, snake_case ↔ camelCase 변환을 담당한다.

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
const TOKEN_KEY = "harudonghwa.accessToken";
const REFRESH_KEY = "harudonghwa.refreshToken";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function isApiError(error: unknown, code?: string): error is ApiError {
  return error instanceof ApiError && (code === undefined || error.code === code);
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "잠시 후 다시 시도해 주세요.";
}

// ---------- 토큰 ----------
// 액세스 토큰은 15분짜리라 자주 만료된다. 401 이 오면 리프레시 토큰으로 새 한 쌍을 받아 한 번만 다시 보낸다.
// 리프레시 토큰은 쓸 때마다 서버가 새로 바꾸므로(회전) 항상 마지막에 받은 것을 저장한다.

let memoryToken: string | null = readStored(TOKEN_KEY);

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string | null) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // 저장소를 못 쓰는 환경에서는 메모리에만 둔다.
  }
}

export function getToken(): string | null {
  return memoryToken;
}

// 다른 탭이 먼저 갱신했을 수 있으니 리프레시 토큰은 늘 저장소에서 다시 읽는다.
let memoryRefresh: string | null = readStored(REFRESH_KEY);
export function getRefreshToken(): string | null {
  return readStored(REFRESH_KEY) ?? memoryRefresh;
}

export function setSession(session: { accessToken: string; refreshToken?: string | null } | null) {
  memoryToken = session?.accessToken ?? null;
  memoryRefresh = session?.refreshToken ?? null;
  writeStored(TOKEN_KEY, memoryToken);
  writeStored(REFRESH_KEY, memoryRefresh);
}

// 예전 코드와의 호환: 액세스 토큰만 바꾼다.
export function setToken(token: string | null) {
  if (token === null) setSession(null);
  else setSession({ accessToken: token, refreshToken: getRefreshToken() });
}

let refreshing: Promise<boolean> | null = null;

// 동시에 여러 요청이 401 을 받아도 갱신은 한 번만 한다.
function refreshSession(): Promise<boolean> {
  refreshing ??= (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return false;
    // 다른 탭이 방금 갱신해 저장소의 액세스 토큰이 바뀌었으면 그걸 쓴다.
    const stored = readStored(TOKEN_KEY);
    if (stored && stored !== memoryToken) {
      memoryToken = stored;
      return true;
    }
    try {
      const response = await fetch(new URL(`${BASE_URL}/api/auth/refresh`, window.location.origin), {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!response.ok) {
        if (response.status === 401) setSession(null);
        return false;
      }
      const data = toCamel<{ accessToken: string; refreshToken: string }>(await response.json());
      setSession({ accessToken: data.accessToken, refreshToken: data.refreshToken });
      return true;
    } catch {
      return false;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

// ---------- 키 변환 ----------

type Json = unknown;

function snakeToCamel(key: string): string {
  return key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
}

function camelToSnake(key: string): string {
  return key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
}

function convertKeys(value: Json, convert: (key: string) => string): Json {
  if (Array.isArray(value)) return value.map((v) => convertKeys(v, convert));
  if (value && typeof value === "object" && value.constructor === Object) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [convert(k), convertKeys(v, convert)]),
    );
  }
  return value;
}

export const toCamel = <T>(value: Json): T => convertKeys(value, snakeToCamel) as T;
export const toSnake = (value: Json): Json => convertKeys(value, camelToSnake);

// ---------- 요청 ----------

interface RequestOptions {
  body?: unknown;
  query?: Record<string, string | undefined>;
  auth?: boolean;
  // JSON 대신 파일을 본문 그대로 보낸다(녹음 등). body 와 함께 쓰지 않는다.
  raw?: Blob;
}

export async function request<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  { body, query, auth = true, raw }: RequestOptions = {},
  retried = false,
): Promise<T> {
  const url = new URL(`${BASE_URL}/api${path}`, window.location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, value);
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (raw) headers["Content-Type"] = raw.type || "application/octet-stream";
  else if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: raw ?? (body === undefined ? undefined : JSON.stringify(toSnake(body))),
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "인터넷 연결을 확인해 주세요.");
  }

  // 액세스 토큰이 만료됐으면 리프레시 토큰으로 갱신하고 한 번만 다시 보낸다.
  if (response.status === 401 && auth && !retried && (await refreshSession())) {
    return request<T>(method, path, { body, query, auth, raw }, true);
  }

  if (response.status === 204) return undefined as T;

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const error = (data as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiError(
      response.status,
      error?.code ?? `HTTP_${response.status}`,
      error?.message ?? "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.",
    );
  }

  return toCamel<T>(data);
}
