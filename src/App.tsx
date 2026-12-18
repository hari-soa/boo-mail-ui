import { useCallback, useEffect, useState } from "react";
import { api, setExpiredHandler } from "./api";
import { Login } from "./components/Login";
import { Mailbox } from "./components/Mailbox";
import { Stars } from "./components/Stars";
import type { Session } from "./types";
import { useIdle } from "./useIdle";

const idleTimeout = 15 * 60 * 1000;

const Secured = ({ email, onLogout }: { email: string; onLogout: () => void }) => {
  useIdle(idleTimeout, onLogout);
  return <Mailbox email={email} onLogout={onLogout} />;
};

export const App = () => {
  const [session, setSession] = useState<Session>();
  const [offline, setOffline] = useState(false);

  const load = useCallback(() => {
    api.session().then(
      (next) => {
        setSession(next);
        setOffline(false);
      },
      () => setOffline(true),
    );
  }, []);

  useEffect(() => {
    setExpiredHandler(load);
    load();
  }, [load]);

  const logout = useCallback(() => {
    void api.logout().catch(() => {}).finally(load);
  }, [load]);

  return (
    <>
      <Stars />
      {!session && !offline ? (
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
