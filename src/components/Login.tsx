import { useState, type FormEvent } from "react";
import { api } from "../api";
import type { Session } from "../types";

export const Login = ({ totpRequired, onLogin }: { totpRequired: boolean; onLogin: (session: Session) => void }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      onLogin(await api.login(email, password, code));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Login failed");
      setPassword("");
      setCode("");
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl border border-line bg-panel/80 p-8">
        <div className="pb-2 text-center">
          <img src="/icons/icon-192.png" alt="" className="mx-auto mb-2 h-28 w-28 mix-blend-screen" />
          <h1 className="font-display text-5xl font-semibold tracking-wide">BooMail</h1>
          <p className="mt-1 font-display text-lg text-muted">Your private night sky</p>
        </div>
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
        {totpRequired && (
          <input
            className="field tracking-[0.4em]"
            aria-label="Verification code"
            placeholder="000000"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        )}
        {error && (
          <p role="alert" className="text-center text-sm text-rose-300">
            {error}
          </p>
        )}
        <button className="primary w-full" disabled={busy}>
          Sign in
        </button>
      </form>
    </main>
  );
};
