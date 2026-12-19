import type { Compose, Counts, Label, LabelInput, Message, Page, Rule, Session, View } from "./types";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

import { setReachable } from "./network";

let csrfToken = "";
export const isNetworkError = (cause: unknown): boolean => cause instanceof ApiError && cause.status === 0;

let onExpired = () => {};

export const setExpiredHandler = (handler: () => void) => {
  onExpired = handler;
};

const call = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    setReachable(false);
    throw new ApiError(0, "You are offline or BooMail cannot reach its server");
  }
  setReachable(true);
  const data = response.status === 204 ? undefined : await response.json().catch(() => undefined);
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/auth/")) onExpired();
    throw new ApiError(response.status, (data as { error?: string } | undefined)?.error ?? "Something went wrong");
  }
  return data as T;
};

const remember = (session: Session): Session => {
  csrfToken = session.csrfToken ?? "";
  return session;
};

export const api = {
  session: () => call<Session>("GET", "/auth/session").then(remember),
  login: (email: string, password: string, code?: string) =>
    call<Session>("POST", "/auth/login", { email, password, ...(code ? { code } : {}) }).then(remember),
  logout: () => call<void>("POST", "/auth/logout").finally(() => remember({ authenticated: false, totpRequired: false })),
  messages: (query: { view: View; label?: string; search?: string; page: number }) => {
    const params = new URLSearchParams({ folder: query.view, page: String(query.page) });
    if (query.label) params.set("label", query.label);
    if (query.search) params.set("q", query.search);
    return call<Page>("GET", `/messages?${params}`);
  },
  counts: () => call<Counts>("GET", "/messages/counts"),
  create: (compose: Compose) => call<Message>("POST", "/messages", compose),
  updateDraft: (id: string, compose: Compose) => call<Message>("PUT", `/messages/${id}`, compose),
  patch: (id: string, changes: Partial<Pick<Message, "isRead" | "isStarred" | "folder" | "labelIds">>) =>
    call<Message>("PATCH", `/messages/${id}`, changes),
  remove: (id: string) => call<void>("DELETE", `/messages/${id}`),
  restore: (id: string) => call<Message>("POST", `/messages/${id}/restore`),
  emptyTrash: () => call<{ deleted: number }>("DELETE", "/trash"),
  labels: () => call<Label[]>("GET", "/labels"),
  createLabel: (input: LabelInput) => call<Label>("POST", "/labels", input),
  updateLabel: (id: string, changes: Partial<LabelInput & { visible: boolean }>) =>
    call<Label>("PATCH", `/labels/${id}`, changes),
  deleteLabel: (id: string) => call<void>("DELETE", `/labels/${id}`),
  addRule: (id: string, rule: Pick<Rule, "kind" | "pattern">) =>
    call<Rule & { applied: number }>("POST", `/labels/${id}/rules`, rule),
  deleteRule: (id: string, ruleId: string) => call<void>("DELETE", `/labels/${id}/rules/${ruleId}`),
  pushKey: () => call<{ publicKey: string | null }>("GET", "/push"),
  subscribePush: (subscription: { endpoint: string; keys: { p256dh: string; auth: string } }) =>
    call<void>("POST", "/push/subscribe", subscription),
  sync: () => call<{ configured: boolean; imported: number }>("POST", "/sync"),
};
