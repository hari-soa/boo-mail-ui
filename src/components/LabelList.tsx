import { useState } from "react";
import { colorClasses } from "../format";
import { labelTree } from "../labels";
import type { Label, LabelInput } from "../types";
import { Icon } from "./Icon";
import { LabelForm } from "./LabelForm";

export interface LabelActions {
  onCreateLabel: (input: LabelInput) => Promise<void>;
  onUpdateLabel: (id: string, input: LabelInput & { visible: boolean }) => Promise<void>;
  onDeleteLabel: (label: Label) => void;
  onRulesChange: () => void;
}

interface Props extends LabelActions {
  labels: Label[];
  active?: string;
  itemClass: (active: boolean) => string;
  onSelect: (id: string) => void;
}

export const LabelList = ({ labels, active, itemClass, onSelect, ...actions }: Props) => {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string>();
  const [showHidden, setShowHidden] = useState(false);
  const tree = labelTree(labels);
  const hidden = tree.filter((node) => !node.label.visible).length;

  return (
    <>
      <div className="mt-5 flex items-center justify-between px-4">
        <h2 className="font-display text-lg text-muted">Labels</h2>
        <button aria-label="New label" className="text-muted hover:text-white" onClick={() => setAdding(!adding)}>
          <Icon name={adding ? "close" : "plus"} />
        </button>
      </div>
      {adding && (
        <LabelForm
          labels={labels}
          onSave={async ({ name, color, parentId }) => {
            await actions.onCreateLabel({ name, color, parentId });
            setAdding(false);
          }}
        />
      )}
      {tree
        .filter((node) => showHidden || node.label.visible || node.label.id === active)
        .map(({ label, depth, path }) => (
          <div key={label.id}>
            <div className="group flex items-center gap-1" style={{ paddingLeft: `${depth}rem` }}>
              <button className={itemClass(active === label.id)} title={path} onClick={() => onSelect(label.id)}>
                <span className={`h-3 w-3 shrink-0 rounded-full ring-1 ring-white/25 ${colorClasses[label.color]}`} />
                <span className="flex-1 truncate text-left">{label.name}</span>
                {label.unread > 0 && <span className="text-xs font-semibold text-white">{label.unread}</span>}
              </button>
              <button
                aria-label={`Edit label ${label.name}`}
                aria-expanded={editing === label.id}
                className="p-1 text-muted hover:text-white md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                onClick={() => setEditing(editing === label.id ? undefined : label.id)}
              >
                <Icon name="drafts" />
              </button>
            </div>
            {editing === label.id && (
              <LabelForm
                labels={labels}
                label={label}
                onSave={async (input) => {
                  await actions.onUpdateLabel(label.id, input);
                  setEditing(undefined);
                }}
                onDelete={() => actions.onDeleteLabel(label)}
                onRulesChange={actions.onRulesChange}
              />
            )}
          </div>
        ))}
      {hidden > 0 && (
        <button className="px-4 py-1 text-left text-xs text-muted hover:text-white" onClick={() => setShowHidden(!showHidden)}>
          {showHidden ? "Hide hidden labels" : `Show ${hidden} hidden`}
        </button>
      )}
    </>
  );
};
