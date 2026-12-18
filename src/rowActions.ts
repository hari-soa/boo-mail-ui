import type { IconName } from "./components/Icon";
import type { Message } from "./types";

export type RowAction =
  | "archive"
  | "delete"
  | "read"
  | "unread"
  | "restore"
  | "spam"
  | "inbox"
  | "star"
  | "unstar"
  | "select";

export interface RowItem {
  action: RowAction;
  label: string;
  icon: IconName;
  tone: "calm" | "danger";
}

const items: Record<RowAction, Omit<RowItem, "action" | "tone"> & { tone?: RowItem["tone"] }> = {
  archive: { label: "Archive", icon: "archive" },
  delete: { label: "Delete", icon: "trash", tone: "danger" },
  read: { label: "Mark as read", icon: "mailOpen" },
  unread: { label: "Mark as unread", icon: "mail" },
  restore: { label: "Restore", icon: "undo" },
  spam: { label: "Report spam", icon: "spam" },
  inbox: { label: "Move to inbox", icon: "inbox" },
  star: { label: "Star", icon: "star" },
  unstar: { label: "Remove star", icon: "star" },
  select: { label: "Select", icon: "select" },
};

export const item = (action: RowAction, message?: Message): RowItem => {
  const found = items[action];
  const label = action === "delete" && message?.folder === "trash" ? "Delete forever" : found.label;
  return { action, label, icon: found.icon, tone: found.tone ?? "calm" };
};

export const swipeActions = (message: Message): { right?: RowItem; left: RowItem } => {
  const left = item("delete", message);
  if (message.folder === "trash") return { right: item("restore"), left };
  if (message.folder === "archive" || message.folder === "spam") return { right: item("inbox"), left };
  if (message.folder === "drafts") return { left };
  return { right: item("archive"), left };
};

export const menuActions = (message: Message): RowItem[] => {
  const { folder } = message;
  const list: RowAction[] = ["select"];
  if (folder !== "drafts") list.push(message.isRead ? "unread" : "read");
  list.push(message.isStarred ? "unstar" : "star");
  if (folder === "trash") list.push("restore");
  if (folder === "archive" || folder === "spam") list.push("inbox");
  if (folder !== "archive" && folder !== "drafts" && folder !== "trash") list.push("archive");
  if (folder !== "spam" && folder !== "drafts" && folder !== "trash") list.push("spam");
  list.push("delete");
  return list.map((action) => item(action, message));
};
