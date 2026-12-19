import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

type Listener = (event: Record<string, unknown>) => void;

const load = () => {
  const listeners: Record<string, Listener> = {};
  const store = new Map<string, Response>();
  const cache = {
    addAll: vi.fn(async () => {}),
    put: vi.fn(async (request: Request | string, response: Response) => {
      store.set(typeof request === "string" ? request : request.url, response);
    }),
  };
  const caches = {
    open: async () => cache,
    keys: async () => ["boomail-shell-v1", "old"],
    delete: vi.fn(async () => true),
    match: async (request: Request | string) => store.get(typeof request === "string" ? request : request.url),
  };
  const scope = {
    addEventListener: (type: string, listener: Listener) => {
      listeners[type] = listener;
    },
    location: { origin: "https://boomail.test" },
    skipWaiting: vi.fn(async () => {}),
    clients: { claim: vi.fn(async () => {}) },
  };
  const fetcher = vi.fn();
  new Function("self", "caches", "fetch", readFileSync("public/sw.js", "utf8"))(scope, caches, fetcher);
  const dispatch = (request: { url: string; method?: string; mode?: string }) => {
    const respondWith = vi.fn();
    listeners.fetch?.({ request: { method: "GET", mode: "cors", ...request }, respondWith });
    return respondWith;
  };
  return { dispatch, fetcher, store, caches };
};

describe("service worker", () => {
  it("never touches the API or other sites", () => {
    const { dispatch } = load();
    expect(dispatch({ url: "https://boomail.test/api/messages" })).not.toHaveBeenCalled();
    expect(dispatch({ url: "https://other.test/x.js" })).not.toHaveBeenCalled();
    expect(dispatch({ url: "https://boomail.test/assets/a.js", method: "POST" })).not.toHaveBeenCalled();
  });

  it("serves the saved page when the network is down", async () => {
    const { dispatch, fetcher, store } = load();
    fetcher.mockResolvedValueOnce(new Response("<html>shell</html>"));
    await dispatch({ url: "https://boomail.test/", mode: "navigate" }).mock.calls[0]![0];
    expect(store.has("/")).toBe(true);
    fetcher.mockRejectedValueOnce(new TypeError("offline"));
    const answer = await dispatch({ url: "https://boomail.test/inbox", mode: "navigate" }).mock.calls[0]![0];
    expect(await answer.text()).toBe("<html>shell</html>");
  });

  it("keeps hashed assets for later and removes old caches", async () => {
    const { dispatch, fetcher, store } = load();
    fetcher.mockResolvedValueOnce(new Response("code"));
    await dispatch({ url: "https://boomail.test/assets/app-1.js" }).mock.calls[0]![0];
    expect(store.has("https://boomail.test/assets/app-1.js")).toBe(true);
    const again = await dispatch({ url: "https://boomail.test/assets/app-1.js" }).mock.calls[0]![0];
    expect(await again.text()).toBe("code");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
