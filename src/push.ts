import { api } from "./api";

export const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const decodeKey = (key: string) =>
  Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (character) => character.charCodeAt(0));

const registerDevice = (subscription: PushSubscription) => {
  const { endpoint, keys } = subscription.toJSON();
  return api.subscribePush({ endpoint: endpoint as string, keys: keys as { p256dh: string; auth: string } });
};

let permissionRequest: Promise<unknown> = Promise.resolve();

export const askPermission = (): void => {
  if (!pushSupported() || Notification.permission !== "default") return;
  permissionRequest = Promise.resolve(Notification.requestPermission()).catch(() => {});
};

export const syncPush = async (): Promise<void> => {
  if (!pushSupported()) return;
  await permissionRequest;
  if (Notification.permission !== "granted") return;
  const { publicKey } = await api.pushKey();
  if (!publicKey) return;
  await navigator.serviceWorker.register("/sw.js");
  const registration = await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeKey(publicKey) }));
  await registerDevice(subscription);
};
