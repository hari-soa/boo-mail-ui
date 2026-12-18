import { useState } from "react";
import { colorClasses } from "../format";
import { labelTree } from "../labels";
import { Icon } from "./Icon";
import type { Label } from "../types";

interface Props {
  labels: Label[];
  applied: string[][];
  onToggle: (id: string, add: boolean) => void;
  onCreate: (name: string) => void;
}

export const LabelMenu = ({ labels, applied, onToggle, onCreate }: Props) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const needle = search.trim().toLowerCase();
  const matches = labelTree(labels).filter((node) => node.path.toLowerCase().includes(needle));
  const known = labels.some((label) => label.parentId === null && label.name.toLowerCase() === needle);

  return (
    <div className="relative">
      <button
        className="ghost flex items-center gap-2 max-md:px-3"
        aria-label="Label as"
        title="Label as"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="tag" />
        <span className="max-md:hidden">Label as</span>
      </button>
      {open && (
        <div
          role="group"
          aria-label="Label as"
          className="absolute left-0 z-10 mt-2 max-h-72 w-60 overflow-y-auto rounded-2xl border border-line bg-raised p-2 shadow-2xl shadow-black"
        >
          <input
            className="field mb-1"
            aria-label="Find or create a label"
            placeholder="Find or create a label"
            maxLength={30}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {matches.map(({ label, path }) => {
            const count = applied.filter((ids) => ids.includes(label.id)).length;
            const all = count === applied.length;
            return (
              <label key={label.id} className="flex cursor-pointer items-center gap-2 px-2 py-1.5 text-sm">
                <input
                  type="checkbox"
                  checked={all}
                  ref={(box) => {
                    if (box) box.indeterminate = count > 0 && !all;
                  }}
                  onChange={() => onToggle(label.id, !all)}
                />
                <span className={`h-3 w-3 shrink-0 rounded-full ring-1 ring-white/25 ${colorClasses[label.color]}`} />
                <span className="truncate">{path}</span>
              </label>
            );
          })}
          {needle && !known && (
            <button
              className="w-full px-2 py-1.5 text-left text-sm text-slate-300 hover:text-white"
              onClick={() => {
                onCreate(search.trim());
                setSearch("");
              }}
            >
              Create "{search.trim()}"
            </button>
          )}
        </div>
      )}
    </div>
  );
};
