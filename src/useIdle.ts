import { useEffect, useRef } from "react";

const events = ["mousemove", "mousedown", "keydown", "scroll", "touchstart"] as const;

export const useIdle = (timeout: number, onIdle: () => void) => {
  const callback = useRef(onIdle);
  callback.current = onIdle;

  useEffect(() => {
    let last = Date.now();
    const touch = () => {
      if (Date.now() - last < timeout) last = Date.now();
    };
    events.forEach((name) => window.addEventListener(name, touch, { passive: true, capture: true }));
    const timer = window.setInterval(() => {
      if (Date.now() - last >= timeout) callback.current();
    }, 5_000);
    return () => {
      window.clearInterval(timer);
      events.forEach((name) => window.removeEventListener(name, touch, { capture: true }));
    };
  }, [timeout]);
};
