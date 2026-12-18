import type { Label, Message, View } from "../types";
import { LabelMenu } from "./LabelMenu";

export type BulkAction = "archive" | "delete" | "read" | "unread" | "restore";

interface Props {
  view: View;
  messages: Message[];
  selected: Message[];
  labels: Label[];
  onSelect: (ids: string[]) => void;
  onAction: (action: BulkAction) => void;
  onToggleLabel: (id: string, add: boolean) => void;
  onCreateLabel: (name: string) => void;
}

export const BulkBar = ({ view, messages, selected, labels, onSelect, onAction, onToggleLabel, onCreateLabel }: Props) => (
  <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
    <input
      type="checkbox"
      aria-label="Select all"
      checked={selected.length === messages.length}
      ref={(box) => {
        if (box) box.indeterminate = selected.length > 0 && selected.length < messages.length;
      }}
      onChange={() => onSelect(selected.length === messages.length ? [] : messages.map((message) => message.id))}
    />
    {selected.length > 0 && (
      <>
        <span className="px-2 text-xs text-muted">{selected.length} selected</span>
        {view === "trash" ? (
          <button className="ghost" onClick={() => onAction("restore")}>
            Restore
          </button>
        ) : (
          <button className="ghost" onClick={() => onAction("archive")}>
            Archive
          </button>
        )}
        <button className="ghost" onClick={() => onAction("delete")}>
          {view === "trash" ? "Delete forever" : "Delete"}
        </button>
        <button className="ghost" onClick={() => onAction("read")}>
          Mark read
        </button>
        <button className="ghost" onClick={() => onAction("unread")}>
          Mark unread
        </button>
        <LabelMenu
          labels={labels}
          applied={selected.map((message) => message.labelIds)}
          onToggle={onToggleLabel}
          onCreate={onCreateLabel}
        />
      </>
    )}
  </div>
);
