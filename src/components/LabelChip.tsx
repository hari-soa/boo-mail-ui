import { colorClasses, colorText } from "../format";
import type { Label } from "../types";
import { Icon } from "./Icon";

interface Props {
  label: Label;
  name?: string;
  onRemove?: () => void;
}

export const LabelChip = ({ label, name = label.name, onRemove }: Props) => (
  <span
    className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-white/15 ${colorText(label.color)} ${colorClasses[label.color]}`}
  >
    {name}
    {onRemove && (
      <button aria-label={`Remove label ${name}`} onClick={onRemove}>
        <Icon name="close" />
      </button>
    )}
  </span>
);
