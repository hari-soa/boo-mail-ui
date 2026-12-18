import { Icon, type IconName } from "./Icon";

interface Props {
  icon: IconName;
  label: string;
  onClick: () => void;
  tone?: "calm" | "danger";
}

export const ActionButton = ({ icon, label, onClick, tone = "calm" }: Props) => (
  <button
    aria-label={label}
    title={label}
    className={`ghost flex items-center gap-2 max-md:px-3 ${tone === "danger" ? "hover:text-rose-300" : ""}`}
    onClick={onClick}
  >
    <Icon name={icon} />
    <span className="max-md:hidden">{label}</span>
  </button>
);
