import { useState, type FormEvent } from "react";
import { api } from "../api";
import { askPermission } from "../push";
import type { Session } from "../types";

export const Login = ({ onLogin }: { onLogin: (session: Session) => void }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const restart = () => {
    setVerifying(false);
    setPassword("");
    setCode("");
    setError("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    askPermission();
    setBusy(true);
    setError("");
    try {
      const session = await api.login(email, password, verifying ? code : undefined);
      if (session.authenticated) return onLogin(session);
      setVerifying(Boolean(session.codeRequired));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Login failed");
      setCode("");
      if (!verifying) setPassword("");
    }
    setBusy(false);
  };

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl border border-line bg-panel/80 p-8">
        <div className="flex items-center justify-center gap-3 pb-2">
          <img src="/icons/icon-192.png" alt="" className="h-20 w-20 shrink-0 animate-float mix-blend-screen" />
          <div>
            <h1 className="font-display text-4xl font-semibold tracking-wide">BooMail</h1>
            <p className="font-display text-lg text-muted">Your private night sky</p>
          </div>
        </div>
        {verifying ? (
          <>
            <p className="text-center text-sm text-muted">Enter the code from your authenticator app</p>
            <input
              key="code"
              className="field text-center tracking-[0.4em]"
              aria-label="Verification code"
              placeholder="000000"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoFocus
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          </>
        ) : (
          <>
            <input
              className="field"
              type="email"
              aria-label="Email"
              placeholder="Email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <input
              className="field"
              type="password"
              aria-label="Password"
              placeholder="Password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </>
        )}
        {error && (
          <p role="alert" className="text-center text-sm text-rose-300">
            {error}
          </p>
        )}
        <button className="primary w-full" disabled={busy}>
          {busy ? (verifying ? "Verifying…" : "Signing in…") : verifying ? "Verify" : "Sign in"}
        </button>
        {verifying && (
          <button type="button" className="ghost w-full" onClick={restart}>
            Back
          </button>
        )}
      </form>
    </main>
  );
};
