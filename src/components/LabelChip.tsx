import { colorClasses } from "../format";
import type { Label } from "../types";

export const LabelChip = ({ label }: { label: Label }) => (
  <span className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold text-white ${colorClasses[label.color]}`}>
    {label.name}
  </span>
);
