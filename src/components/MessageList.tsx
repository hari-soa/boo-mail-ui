import { formatDate } from "../format";
import type { Label, Message, View } from "../types";
import { swipeActions, type RowAction } from "../rowActions";
import { Icon } from "./Icon";
import { LabelChip } from "./LabelChip";
import { SwipeRow } from "./SwipeRow";

const emptyTitles: Record<View, string> = {
  inbox: "Nothing but stars here",
  starred: "No starred messages yet",
  sent: "Nothing sent yet",
  drafts: "No drafts",
  archive: "The archive is empty",
  spam: "No spam, the sky is clear",
  trash: "The trash is empty",
  all: "Nothing but stars here",
};

const emptyHints: Partial<Record<View, string>> = {
  starred: "Tap the star next to a message to find it here.",
  trash: "Deleted messages stay here until you delete them forever.",
};

interface Props {
  view: View;
  messages: Message[];
  labels: Label[];
  onOpen: (message: Message) => void;
  onStar: (message: Message) => void;
  onAct: (message: Message, action: RowAction) => Promise<unknown> | void;
  onMenu: (message: Message) => void;
  selected: string[];
  onSelect: (ids: string[]) => void;
}

export const MessageList = ({ view, messages, labels, onOpen, onStar, onAct, onMenu, selected, onSelect }: Props) => {
  if (!messages.length) {
    return (
      <div className="animate-rise flex h-full flex-col items-center justify-center gap-2 p-10 text-center text-muted">
        <img src="/icons/icon-192.png" alt="" className="h-16 w-16 animate-float opacity-80 mix-blend-screen" />
        <p className="font-display text-2xl">{emptyTitles[view]}</p>
        {emptyHints[view] && <p className="text-sm">{emptyHints[view]}</p>}
      </div>
    );
  }

  return (
    <ul aria-label="Messages" className="divide-y divide-line/70">
      {messages.map((message, index) => {
        const unread = !message.isRead;
        const outgoing = message.folder === "sent" || message.folder === "drafts";
        const who = outgoing ? `To: ${message.to.join(", ") || "nobody yet"}` : message.from.replace(/\s*<.*>$/, "");
        return (
          <SwipeRow
            key={message.id}
            delay={Math.min(index, 10) * 35}
            {...swipeActions(message)}
            onAct={(action) => onAct(message, action)}
            onLongPress={() => onMenu(message)}
            className={`pl-3 hover:bg-raised/70 ${unread ? "bg-raised/40" : ""}`}
          >
            <input
              type="checkbox"
              aria-label={`Select ${message.subject || "(no subject)"}`}
              checked={selected.includes(message.id)}
              onChange={() =>
                onSelect(
                  selected.includes(message.id)
                    ? selected.filter((id) => id !== message.id)
                    : [...selected, message.id],
                )
              }
            />
            <button
              aria-label={message.isStarred ? "Remove star" : "Add star"}
              aria-pressed={message.isStarred}
              className={`p-1 ${message.isStarred ? "text-white" : "text-slate-600 hover:text-white"}`}
              onClick={() => onStar(message)}
            >
              <Icon name="star" filled={message.isStarred} className={message.isStarred ? "animate-pop" : ""} />
            </button>
            <button
              className={`grid min-w-0 flex-1 grid-cols-[1fr_auto] items-center gap-x-3 py-3 pr-4 text-left text-sm md:grid-cols-[11rem_1fr_auto] ${
                unread ? "font-bold text-white" : "text-slate-400"
              }`}
              onClick={() => onOpen(message)}
            >
              <span className="truncate">{who}</span>
              <span className="order-3 col-span-2 flex min-w-0 items-center gap-2 md:order-none md:col-span-1">
                {labels
                  .filter((label) => message.labelIds.includes(label.id))
                  .map((label) => (
                    <LabelChip key={label.id} label={label} />
                  ))}
                <span className="truncate">
                  {message.subject || "(no subject)"}
                  <span className="font-normal text-muted"> · {message.body.slice(0, 120)}</span>
                </span>
              </span>
              <time className="text-xs" dateTime={message.date}>
                {formatDate(message.date)}
              </time>
            </button>
          </SwipeRow>
        );
      })}
    </ul>
  );
};
