import { colorClasses } from "../format";
import type { Color } from "../types";

const colors = Object.keys(colorClasses) as Color[];

export const ColorPicker = ({ value, onChange }: { value: Color; onChange: (color: Color) => void }) => (
  <div className="flex flex-wrap gap-2">
    {colors.map((option) => (
      <button
        key={option}
        type="button"
        aria-label={option}
        aria-pressed={value === option}
        className={`h-6 w-6 rounded-full border ${colorClasses[option]} ${value === option ? "border-white" : "border-line"}`}
        onClick={() => onChange(option)}
      />
    ))}
  </div>
);
