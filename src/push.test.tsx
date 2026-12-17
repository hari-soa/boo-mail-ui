import { afterEach, describe, expect, it, vi } from "vitest";
import { askPermission, syncPush } from "./push";

const subscription = {
  toJSON: () => ({ endpoint: "https://push.example/device", keys: { p256dh: "key", auth: "auth" } }),
};

const stubBrowser = (permission: NotificationPermission) => {
  const subscribe = vi.fn().mockResolvedValue(subscription);
  const registration = { pushManager: { getSubscription: vi.fn().mockResolvedValue(null), subscribe } };
  const notification = {
    permission,
    requestPermission: vi.fn(async () => {
      notification.permission = "granted";
      return "granted";
    }),
  };
  vi.stubGlobal("Notification", notification);
  vi.stubGlobal("PushManager", class {});
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: { register: vi.fn(), ready: Promise.resolve(registration) },
  });
  return { notification, subscribe };
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "serviceWorker");
});

describe("notifications", () => {
  it("asks for permission, then registers the device", async () => {
    const { notification, subscribe } = stubBrowser("default");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) =>
        String(input) === "/api/push"
          ? new Response(JSON.stringify({ publicKey: "a2V5" }))
          : new Response(null, { status: 204 }),
      );
    askPermission();
    await syncPush();
    expect(notification.requestPermission).toHaveBeenCalledOnce();
    expect(subscribe).toHaveBeenCalledOnce();
    expect(fetchSpy).toHaveBeenCalledWith("/api/push/subscribe", expect.objectContaining({ method: "POST" }));
  });

  it("does nothing when notifications are blocked", async () => {
    const { subscribe } = stubBrowser("denied");
    askPermission();
    await syncPush();
    expect(subscribe).not.toHaveBeenCalled();
  });
});
