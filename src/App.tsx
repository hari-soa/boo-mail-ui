import { useCallback, useEffect, useState } from "react";
import { api, isNetworkError, setExpiredHandler } from "./api";
import { Login } from "./components/Login";
import { Mailbox } from "./components/Mailbox";
import { Stars } from "./components/Stars";
import { idleTimeout, readSession, rememberSession, touchSession, usable, wipeOffline } from "./offline";
import { useOnline } from "./network";
import type { Session } from "./types";
import { useIdle } from "./useIdle";

const activityEvents = ["mousedown", "keydown", "scroll", "touchstart"] as const;

const Secured = ({ email, onLogout }: { email: string; onLogout: () => void }) => {
  useIdle(idleTimeout, onLogout);

  useEffect(() => {
    let last = 0;
    const touch = () => {
      if (Date.now() - last < 15_000) return;
      last = Date.now();
      void touchSession();
    };
    activityEvents.forEach((name) => window.addEventListener(name, touch, { passive: true, capture: true }));
    return () => activityEvents.forEach((name) => window.removeEventListener(name, touch, { capture: true }));
  }, []);

  return <Mailbox email={email} onLogout={onLogout} />;
};

export const App = () => {
  const [session, setSession] = useState<Session>();
  const [offline, setOffline] = useState(false);
  const [away, setAway] = useState<string>();
  const online = useOnline();

  const load = useCallback(() => {
    api.session().then(
      (next) => {
        setSession(next);
        setOffline(false);
        setAway(undefined);
        if (next.authenticated) void rememberSession(next.email ?? "");
        else void wipeOffline();
      },
      async (cause) => {
        const saved = isNetworkError(cause) ? await readSession() : undefined;
        if (usable(saved)) {
          setAway(saved.email);
          setOffline(false);
        } else {
          if (saved) void wipeOffline();
          setOffline(true);
        }
      },
    );
  }, []);

  useEffect(() => {
    setExpiredHandler(load);
    load();
  }, [load]);

  useEffect(() => {
    if (online && (away || offline)) load();
  }, [online, away, offline, load]);

  const logout = useCallback(() => {
    setAway(undefined);
    void wipeOffline().then(() => api.logout().catch(() => {})).finally(load);
  }, [load]);

  return (
    <>
      <Stars />
      {away ? (
        <Secured email={away} onLogout={logout} />
      ) : !session && !offline ? (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-4" aria-busy="true">
          <img src="/icons/icon-192.png" alt="" className="h-20 w-20 animate-pulse mix-blend-screen" />
          <p className="font-display text-2xl tracking-wide text-muted">BooMail</p>
        </main>
      ) : offline ? (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-4">
          <p className="font-display text-2xl">BooMail cannot reach its server</p>
          <button className="ghost" onClick={load}>
            Try again
          </button>
        </main>
      ) : session?.authenticated ? (
        <Secured email={session.email ?? ""} onLogout={logout} />
      ) : (
        session && <Login onLogin={setSession} />
      )}
    </>
  );
};
