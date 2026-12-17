import { useState, type FormEvent } from "react";
import { branchIds, labelTree } from "../labels";
import type { Label, LabelInput } from "../types";
import { ColorPicker } from "./ColorPicker";

interface Props {
  labels: Label[];
  label?: Label;
  onSave: (input: LabelInput & { visible: boolean }) => Promise<void>;
  onDelete?: () => void;
}

export const LabelForm = ({ labels, label, onSave, onDelete }: Props) => {
  const [name, setName] = useState(label?.name ?? "");
  const [color, setColor] = useState(label?.color ?? "midnight");
  const [parentId, setParentId] = useState(label?.parentId ?? "");
  const [visible, setVisible] = useState(label?.visible ?? true);
  const excluded = label ? branchIds(labels, label.id) : [];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim()) await onSave({ name: name.trim(), color, parentId: parentId || null, visible });
  };

  return (
    <form onSubmit={submit} className="space-y-2 rounded-2xl border border-line p-3">
      <input
        className="field"
        aria-label="Label name"
        placeholder="Label name"
        maxLength={30}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <select
        className="field"
        aria-label="Nest under"
        value={parentId}
        onChange={(event) => setParentId(event.target.value)}
      >
        <option value="">No parent label</option>
        {labelTree(labels)
          .filter((node) => !excluded.includes(node.label.id))
          .map((node) => (
            <option key={node.label.id} value={node.label.id}>
              {node.path}
            </option>
          ))}
      </select>
      <ColorPicker value={color} onChange={setColor} />
      {label && (
        <label className="flex items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} />
          Show in the label list
        </label>
      )}
      <button className="ghost w-full">{label ? "Save label" : "Create label"}</button>
      {onDelete && (
        <button type="button" className="ghost w-full text-rose-300" onClick={onDelete}>
          Delete label
        </button>
      )}
    </form>
  );
};
