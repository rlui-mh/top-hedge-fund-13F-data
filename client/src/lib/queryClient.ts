import { QueryClient, QueryFunction } from "@tanstack/react-query";

/* ----------------------------------------------------------------------
 * Data access.
 *
 * Two modes:
 *   - Server (npm run dev / npm start): GET /api/... from the Express server.
 *   - Static (npm run build:static): VITE_STATIC_API is "true" and every
 *     /api/... GET is read from pre-exported JSON at `${BASE_URL}api/<path>.json`
 *     (see script/build-static.ts). This is how richardlui.dev/games/stocks/ runs.
 * ---------------------------------------------------------------------- */

const API_BASE = "__PORT_5000__".startsWith("__") ? "" : "__PORT_5000__";
const STATIC_API = import.meta.env.VITE_STATIC_API === "true";
const BASE = import.meta.env.BASE_URL;

function staticUrl(apiPath: string): string {
  const p = apiPath.split("?")[0].replace(/^\/+/, "").replace(/\/+$/, "").replace(/^api\//, "");
  return `${BASE}api/${p}.json`;
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

async function fetchApi(apiPath: string): Promise<Response> {
  if (!STATIC_API) return fetch(`${API_BASE}${apiPath}`);
  const res = await fetch(staticUrl(apiPath));
  // Static hosts often rewrite unknown paths to index.html; treat non-JSON as missing.
  if (res.ok && !(res.headers.get("content-type") ?? "").includes("json")) {
    return new Response(`${apiPath} not found`, { status: 404 });
  }
  return res;
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  if (STATIC_API) {
    if (method.toUpperCase() !== "GET") throw new Error("Read-only static build");
    const res = await fetchApi(url);
    await throwIfResNotOk(res);
    return res;
  }
  const res = await fetch(`${API_BASE}${url}`, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetchApi(queryKey.join("/"));

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
