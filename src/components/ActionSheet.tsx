import { useRef } from "react";
import { menuActions, type RowAction } from "../rowActions";
import type { Message } from "../types";
import { Icon } from "./Icon";

interface Props {
  message: Message;
  onPick: (action: RowAction) => void;
  onClose: () => void;
}

export const ActionSheet = ({ message, onPick, onClose }: Props) => {
  const openedAt = useRef(Date.now());

  const closeFromBackdrop = () => {
    if (Date.now() - openedAt.current > 400) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        aria-label="Close actions"
        className="animate-fade absolute inset-0 bg-black/60 backdrop-blur-[1px]"
        onClick={closeFromBackdrop}
      />
      <div
        role="dialog"
        aria-label="Message actions"
        className="animate-sheet relative w-full max-w-sm rounded-t-3xl border border-line bg-raised p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-2xl shadow-black sm:rounded-3xl"
      >
        <span aria-hidden="true" className="mx-auto mb-2 block h-1 w-10 rounded-full bg-line sm:hidden" />
        <p className="truncate px-3 pb-2 font-display text-xl">{message.subject || "(no subject)"}</p>
        <ul>
          {menuActions(message).map(({ action, label, icon, tone }) => (
            <li key={action}>
              <button
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm hover:bg-panel ${
                  tone === "danger" ? "text-rose-300" : "text-slate-200"
                }`}
                onClick={() => onPick(action)}
              >
                <Icon name={icon} filled={action === "unstar" || action === "star"} />
                {label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
