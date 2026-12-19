import type { Counts, Label, Message } from "./types";

export type CachedView = "inbox" | "drafts";

export interface Snapshot {
  items: Message[];
  labels: Label[];
  counts: Counts;
  savedAt: number;
}

export interface SessionSnapshot {
  email: string;
  loginAt: number;
  activeAt: number;
}

export const idleTimeout = 15 * 60 * 1000;
export const sessionLimit = 12 * 60 * 60 * 1000;
const maxItems = 200;

const openDatabase = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("boomail-offline", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("kv");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const run = async <T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> => {
  try {
    const database = await openDatabase();
    return await new Promise<T | undefined>((resolve, reject) => {
      const transaction = database.transaction("kv", mode);
      const request = action(transaction.objectStore("kv"));
      transaction.oncomplete = () => {
        database.close();
        resolve(request.result);
      };
      transaction.onerror = transaction.onabort = () => {
        database.close();
        reject(transaction.error);
      };
    });
  } catch {
    return undefined;
  }
};

const write = (key: string, value: unknown) => run("readwrite", (store) => store.put(value, key));
const read = <T>(key: string) => run<T>("readonly", (store) => store.get(key));

export const isCached = (view: string, label: string | undefined, search: string): view is CachedView =>
  !label && !search && (view === "inbox" || view === "drafts");

export const saveView = (view: CachedView, snapshot: Omit<Snapshot, "savedAt">) =>
  write(`view:${view}`, { ...snapshot, items: snapshot.items.slice(0, maxItems), savedAt: Date.now() });

export const readView = (view: CachedView) => read<Snapshot>(`view:${view}`);

export const readSession = () => read<SessionSnapshot>("session");

export const usable = (snapshot: SessionSnapshot | undefined, now = Date.now()): snapshot is SessionSnapshot =>
  Boolean(snapshot) && now - (snapshot as SessionSnapshot).activeAt < idleTimeout && now - (snapshot as SessionSnapshot).loginAt < sessionLimit;

export const rememberSession = async (email: string) => {
  const now = Date.now();
  const existing = await readSession();
  const keep = existing?.email === email && usable(existing, now);
  await write("session", { email, loginAt: keep ? existing.loginAt : now, activeAt: now } satisfies SessionSnapshot);
};

export const touchSession = async () => {
  const existing = await readSession();
  if (usable(existing)) await write("session", { ...existing, activeAt: Date.now() });
};

export const wipeOffline = () => run("readwrite", (store) => store.clear());
