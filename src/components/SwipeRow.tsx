import { useRef, useState, type ReactNode, type TouchEvent } from "react";
import type { RowItem } from "../rowActions";
import { Icon } from "./Icon";

interface Props {
  right?: RowItem;
  left?: RowItem;
  onAct: (action: RowItem["action"]) => Promise<unknown> | void;
  onLongPress: () => void;
  className?: string;
  delay?: number;
  children: ReactNode;
}

const trigger = 96;
const lock = 10;
const hold = 500;
const edge = 24;

export const SwipeRow = ({ right, left, onAct, onLongPress, className = "", delay = 0, children }: Props) => {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const gesture = useRef<{ x: number; y: number; mode?: "x" | "y" } | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);
  const swallow = useRef(false);

  const stopTimer = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  };

  const start = (event: TouchEvent) => {
    const touch = event.touches[0];
    if (!touch || event.touches.length > 1) return;
    swallow.current = false;
    if (touch.clientX <= edge) {
      gesture.current = undefined;
      return;
    }
    gesture.current = { x: touch.clientX, y: touch.clientY };
    stopTimer();
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      if (gesture.current && !gesture.current.mode) {
        swallow.current = true;
        gesture.current = undefined;
        onLongPress();
      }
    }, hold);
  };

  const move = (event: TouchEvent) => {
    const touch = event.touches[0];
    const current = gesture.current;
    if (!touch || !current) return;
    const dx = touch.clientX - current.x;
    const dy = touch.clientY - current.y;
    if (!current.mode) {
      if (Math.abs(dx) > lock && Math.abs(dx) > Math.abs(dy)) current.mode = "x";
      else if (Math.abs(dy) > lock) current.mode = "y";
      else return;
      stopTimer();
      if (current.mode === "x") setDragging(true);
    }
    if (current.mode !== "x") return;
    const allowed = dx > 0 ? right : left;
    setOffset(allowed ? Math.max(-160, Math.min(160, dx)) : dx / 6);
  };

  const end = () => {
    stopTimer();
    const current = gesture.current;
    gesture.current = undefined;
    setDragging(false);
    if (current?.mode === "x") {
      swallow.current = true;
      const chosen = offset >= trigger ? right : offset <= -trigger ? left : undefined;
      if (chosen) {
        setOffset(offset > 0 ? window.innerWidth : -window.innerWidth);
        void Promise.resolve(onAct(chosen.action)).finally(() => setOffset(0));
        return;
      }
    }
    setOffset(0);
  };

  const pending = offset > 0 ? right : offset < 0 ? left : undefined;
  const ready = Math.abs(offset) >= trigger;

  return (
    <li
      className="animate-rise relative touch-pan-y overflow-hidden select-none [-webkit-touch-callout:none]"
      style={{ animationDelay: `${delay}ms` }}
      onTouchStart={start}
      onTouchMove={move}
      onTouchEnd={end}
      onTouchCancel={end}
      onContextMenu={(event) => {
        event.preventDefault();
        onLongPress();
      }}
      onClickCapture={(event) => {
        if (!swallow.current) return;
        swallow.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      {pending && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 flex items-center px-6 text-sm font-semibold text-white ${
            pending.tone === "danger" ? "bg-danger" : "bg-teal-deep"
          } ${offset > 0 ? "justify-start" : "justify-end"} ${ready ? "" : "opacity-80"}`}
        >
          <span className="flex items-center gap-2">
            <Icon name={pending.icon} />
            {pending.label}
          </span>
        </div>
      )}
      <div
        className={`relative flex items-center gap-2 ${offset !== 0 ? "bg-panel" : ""} ${className}`}
        style={{ transform: `translateX(${offset}px)`, transition: dragging ? "none" : "transform 0.2s ease" }}
      >
        {children}
      </div>
    </li>
  );
};
