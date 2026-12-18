export type Folder = "inbox" | "sent" | "drafts" | "archive" | "spam" | "trash";
export type View = Folder | "starred" | "all";
export type Color =
  | "midnight"
  | "army"
  | "teal"
  | "rust"
  | "ochre"
  | "slate"
  | "indigo"
  | "white"
  | "blue"
  | "orange"
  | "green"
  | "graphite";

export interface Session {
  authenticated: boolean;
  totpRequired: boolean;
  codeRequired?: boolean;
  email?: string;
  csrfToken?: string;
}

export interface Message {
  id: string;
  folder: Folder;
  from: string;
  to: string[];
  cc: string[];
  subject: string;
  body: string;
  isRead: boolean;
  isStarred: boolean;
  labelIds: string[];
  date: string;
}

export interface Rule {
  id: string;
  kind: "sender" | "keyword";
  pattern: string;
  builtin: boolean;
}

export interface Label {
  system: boolean;
  rules: Rule[];
  id: string;
  name: string;
  color: Color;
  parentId: string | null;
  visible: boolean;
  unread: number;
}

export interface LabelInput {
  name: string;
  color: Color;
  parentId: string | null;
}

export type Counts = Record<View, number>;

export interface Page {
  items: Message[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Compose {
  to: string[];
  cc: string[];
  subject: string;
  body: string;
  draft: boolean;
}
