import type { Color, Compose, Message } from "./types";

export const colorClasses: Record<Color, string> = {
  midnight: "bg-midnight",
  army: "bg-army",
  teal: "bg-teal-deep",
  rust: "bg-rust",
  ochre: "bg-ochre",
  slate: "bg-slate-deep",
  indigo: "bg-indigo-deep",
  white: "bg-label-white",
  blue: "bg-label-blue",
  orange: "bg-label-orange",
  green: "bg-label-green",
  graphite: "bg-graphite",
};

export const colorText = (color: Color): string => (color === "white" ? "text-night" : "text-white");

export const formatDate = (iso: string, now = new Date()): string => {
  const date = new Date(iso);
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
};

export const splitAddresses = (value: string): string[] =>
  value
    .split(/[,;\s]+/)
    .map((address) => address.trim())
    .filter(Boolean);

export interface Draft {
  id?: string;
  to: string;
  cc: string;
  subject: string;
  body: string;
}

export const emptyDraft: Draft = { to: "", cc: "", subject: "", body: "" };

export const toCompose = (draft: Draft, asDraft: boolean): Compose => ({
  to: splitAddresses(draft.to),
  cc: splitAddresses(draft.cc),
  subject: draft.subject,
  body: draft.body,
  draft: asDraft,
});

export const fromMessage = (message: Message): Draft => ({
  id: message.id,
  to: message.to.join(", "),
  cc: message.cc.join(", "),
  subject: message.subject,
  body: message.body,
});

const quote = (message: Message): string =>
  `\n\nOn ${new Date(message.date).toLocaleString("en-GB")}, ${message.from} wrote:\n${message.body
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n")}`;

const prefixed = (prefix: string, subject: string): string =>
  subject.startsWith(prefix) ? subject : `${prefix} ${subject}`;

export const replyTo = (message: Message): Draft => ({
  ...emptyDraft,
  to: message.folder === "sent" ? message.to.join(", ") : (/<([^<>]+)>[^<>]*$/.exec(message.from)?.[1] ?? message.from),
  subject: prefixed("Re:", message.subject),
  body: quote(message),
});

export const forward = (message: Message): Draft => ({
  ...emptyDraft,
  subject: prefixed("Fwd:", message.subject),
  body: quote(message),
});
