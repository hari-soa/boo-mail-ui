import { useEffect, useRef } from "react";

const edge = 24;
const distance = 80;
const drift = 60;
const duration = 700;

export const useEdgeSwipe = (onSwipe: () => void) => {
  const callback = useRef(onSwipe);
  callback.current = onSwipe;

  useEffect(() => {
    let start: { x: number; y: number; time: number } | undefined;
    const down = (event: TouchEvent) => {
      const touch = event.touches[0];
      start = event.touches.length === 1 && touch && touch.clientX <= edge
        ? { x: touch.clientX, y: touch.clientY, time: Date.now() }
        : undefined;
    };
    const up = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      const origin = start;
      start = undefined;
      if (!touch || !origin) return;
      const horizontal = touch.clientX - origin.x;
      const vertical = Math.abs(touch.clientY - origin.y);
      if (horizontal >= distance && vertical <= drift && Date.now() - origin.time <= duration) callback.current();
    };
    const cancel = () => {
      start = undefined;
    };
    window.addEventListener("touchstart", down, { passive: true });
    window.addEventListener("touchend", up, { passive: true });
    window.addEventListener("touchcancel", cancel, { passive: true });
    return () => {
      window.removeEventListener("touchstart", down);
      window.removeEventListener("touchend", up);
      window.removeEventListener("touchcancel", cancel);
    };
  }, []);
};
