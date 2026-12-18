import { useEffect, useRef, useState, type RefObject } from "react";

const threshold = 72;
const limit = 110;

export const usePullToRefresh = (target: RefObject<HTMLElement | null>, onRefresh: () => void, enabled: boolean) => {
  const [pull, setPull] = useState(0);
  const callback = useRef(onRefresh);
  callback.current = onRefresh;

  useEffect(() => {
    const node = target.current;
    if (!node || !enabled) return;
    let startY: number | undefined;
    let distance = 0;

    const down = (event: TouchEvent) => {
      const touch = event.touches[0];
      startY = node.scrollTop <= 0 && event.touches.length === 1 && touch ? touch.clientY : undefined;
      distance = 0;
    };
    const move = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (startY === undefined || !touch) return;
      if (node.scrollTop > 0) {
        startY = undefined;
        setPull(0);
        return;
      }
      distance = Math.min(limit, Math.max(0, (touch.clientY - startY) * 0.5));
      setPull(distance);
    };
    const end = () => {
      const done = distance >= threshold;
      startY = undefined;
      distance = 0;
      setPull(0);
      if (done) callback.current();
    };

    node.addEventListener("touchstart", down, { passive: true });
    node.addEventListener("touchmove", move, { passive: true });
    node.addEventListener("touchend", end, { passive: true });
    node.addEventListener("touchcancel", end, { passive: true });
    return () => {
      node.removeEventListener("touchstart", down);
      node.removeEventListener("touchmove", move);
      node.removeEventListener("touchend", end);
      node.removeEventListener("touchcancel", end);
    };
  }, [target, enabled]);

  return { pull, ready: pull >= threshold };
};
