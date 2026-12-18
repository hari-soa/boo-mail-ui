import { useCallback, useEffect, useRef } from "react";

export type Closer = () => boolean | void;

export const useBackLayers = (layers: boolean[], closers: Closer[]) => {
  const count = layers.filter(Boolean).length;
  const pushed = useRef(0);
  const ignored = useRef(0);
  const latest = useRef({ layers, closers });
  latest.current = { layers, closers };

  const closeTop = useCallback((): boolean => {
    const { layers: open, closers: close } = latest.current;
    for (let index = open.length - 1; index >= 0; index -= 1) {
      if (open[index]) return close[index]?.() !== false;
    }
    return true;
  }, []);

  useEffect(() => {
    if (count > pushed.current) {
      for (let index = pushed.current; index < count; index += 1) window.history.pushState({ layer: index }, "");
      pushed.current = count;
    } else if (count < pushed.current) {
      const extra = pushed.current - count;
      pushed.current = count;
      ignored.current += 1;
      window.history.go(-extra);
    }
  }, [count]);

  useEffect(() => {
    const onPop = () => {
      if (ignored.current > 0) {
        ignored.current -= 1;
        return;
      }
      if (pushed.current === 0) return;
      pushed.current -= 1;
      if (!closeTop()) {
        window.history.pushState({ layer: pushed.current }, "");
        pushed.current += 1;
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && pushed.current > 0) closeTop();
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
    };
  }, [closeTop]);

  return useCallback((): boolean => {
    if (pushed.current === 0) return false;
    window.history.back();
    return true;
  }, []);
};
