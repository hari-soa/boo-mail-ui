import type { Counts, Label, View } from "../types";
import { Icon, type IconName } from "./Icon";
import { LabelList, type LabelActions } from "./LabelList";

const unreadViews: View[] = ["inbox", "spam"];

const shown = (count: number): string => (count > 999 ? "999+" : String(count));

const folders: { view: View; name: string; icon: IconName }[] = [
  { view: "inbox", name: "Inbox", icon: "inbox" },
  { view: "starred", name: "Starred", icon: "star" },
  { view: "sent", name: "Sent", icon: "sent" },
  { view: "drafts", name: "Drafts", icon: "drafts" },
  { view: "archive", name: "Archive", icon: "archive" },
  { view: "spam", name: "Spam", icon: "spam" },
  { view: "trash", name: "Trash", icon: "trash" },
  { view: "all", name: "All mail", icon: "all" },
];

interface Props extends LabelActions {
  view: View;
  label?: string;
  counts: Counts;
  labels: Label[];
  onCompose: () => void;
  onSignOut: () => void;
  onSelect: (view: View, label?: string) => void;
}

export const Sidebar = ({ view, label, counts, labels, onCompose, onSelect, onSignOut, ...actions }: Props) => {
  const item = (active: boolean) =>
    `flex w-full items-center gap-3 rounded-full px-4 py-2 text-sm transition ${
      active ? "bg-raised text-white" : "text-slate-400 hover:bg-panel hover:text-white"
    }`;

  return (
    <nav aria-label="Folders" className="flex h-full flex-col gap-1 overflow-y-auto p-3">
      <button className="primary mb-3 flex items-center justify-center gap-2" onClick={onCompose}>
        <Icon name="plus" />
        Compose
      </button>
      {folders.map((folder) => {
        const count = counts[folder.view];
        const unread = unreadViews.includes(folder.view);
        return (
          <button
            key={folder.view}
            className={item(!label && view === folder.view)}
            aria-current={!label && view === folder.view ? "page" : undefined}
            onClick={() => onSelect(folder.view)}
          >
            <Icon name={folder.icon} />
            <span className="flex-1 text-left">{folder.name}</span>
            {count > 0 && (
              <span
                aria-label={`${count} ${unread ? "unread" : "messages"}`}
                className={`text-xs tabular-nums ${unread ? "font-bold text-white" : "text-muted"}`}
              >
                {shown(count)}
              </span>
            )}
          </button>
        );
      })}
      <LabelList labels={labels} active={label} itemClass={item} onSelect={(id) => onSelect("all", id)} {...actions} />
      <div className="mt-auto pt-4">
        <button className="ghost w-full" onClick={onSignOut}>
          Sign out
        </button>
      </div>
    </nav>
  );
};
