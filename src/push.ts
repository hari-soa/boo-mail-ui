import { api } from "./api";

export const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const decodeKey = (key: string) =>
  Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (character) => character.charCodeAt(0));

const registerDevice = (subscription: PushSubscription) => {
  const { endpoint, keys } = subscription.toJSON();
  return api.subscribePush({ endpoint: endpoint as string, keys: keys as { p256dh: string; auth: string } });
};

const currentSubscription = async () => {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? undefined;
};

export const restorePush = async (): Promise<boolean> => {
  if (!pushSupported() || Notification.permission !== "granted") return false;
  const subscription = await currentSubscription();
  if (!subscription) return false;
  await registerDevice(subscription);
  return true;
};

export const enablePush = async (publicKey: string): Promise<void> => {
  if ((await Notification.requestPermission()) !== "granted") {
    throw new Error("Allow notifications for BooMail in your device settings");
  }
  await navigator.serviceWorker.register("/sw.js");
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: decodeKey(publicKey),
  });
  await registerDevice(subscription);
};

export const disablePush = async (): Promise<void> => {
  const subscription = await currentSubscription();
  if (!subscription) return;
  await api.unsubscribePush(subscription.endpoint);
  await subscription.unsubscribe();
};
