import { useState, type FormEvent } from "react";
import { colorClasses } from "../format";
import type { Color, Counts, Label, View } from "../types";
import { Icon, type IconName } from "./Icon";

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

const colors = Object.keys(colorClasses) as Color[];

interface Props {
  view: View;
  label?: string;
  counts: Counts;
  labels: Label[];
  onCompose: () => void;
  onSelect: (view: View, label?: string) => void;
  onCreateLabel: (name: string, color: Color) => Promise<void>;
  onDeleteLabel: (label: Label) => void;
}

export const Sidebar = ({ view, label, counts, labels, onCompose, onSelect, onCreateLabel, onDeleteLabel }: Props) => {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState<Color>("midnight");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    await onCreateLabel(name.trim(), color);
    setName("");
    setAdding(false);
  };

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
        const count = counts[folder.view as keyof Counts];
        return (
          <button
            key={folder.view}
            className={item(!label && view === folder.view)}
            aria-current={!label && view === folder.view ? "page" : undefined}
            onClick={() => onSelect(folder.view)}
          >
            <Icon name={folder.icon} />
            <span className="flex-1 text-left">{folder.name}</span>
            {count ? <span className="text-xs font-semibold text-white">{count}</span> : null}
          </button>
        );
      })}
      <div className="mt-5 flex items-center justify-between px-4">
        <h2 className="font-display text-lg text-muted">Labels</h2>
        <button aria-label="New label" className="text-muted hover:text-white" onClick={() => setAdding(!adding)}>
          <Icon name={adding ? "close" : "plus"} />
        </button>
      </div>
      {adding && (
        <form onSubmit={submit} className="space-y-2 rounded-2xl border border-line p-3">
          <input
            className="field"
            aria-label="Label name"
            placeholder="Label name"
            maxLength={30}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {colors.map((option) => (
              <button
                key={option}
                type="button"
                aria-label={option}
                aria-pressed={color === option}
                className={`h-6 w-6 rounded-full border ${colorClasses[option]} ${
                  color === option ? "border-white" : "border-line"
                }`}
                onClick={() => setColor(option)}
              />
            ))}
          </div>
          <button className="ghost w-full">Create label</button>
        </form>
      )}
      {labels.map((entry) => (
        <div key={entry.id} className="group flex items-center gap-1">
          <button className={item(label === entry.id)} onClick={() => onSelect("all", entry.id)}>
            <span className={`h-3 w-3 rounded-full ring-1 ring-white/25 ${colorClasses[entry.color]}`} />
            <span className="truncate">{entry.name}</span>
          </button>
          <button
            aria-label={`Delete label ${entry.name}`}
            className="p-1 text-muted opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            onClick={() => onDeleteLabel(entry)}
          >
            <Icon name="close" />
          </button>
        </div>
      ))}
    </nav>
  );
};
