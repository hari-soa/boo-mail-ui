import { useEffect, useState, type FormEvent, type RefObject } from "react";
import { api } from "../api";
import { toCompose, type Draft } from "../format";
import { Icon } from "./Icon";

interface Props {
  initial: Draft;
  onClose: () => void;
  onDone: (notice: string) => void;
  closeRef?: RefObject<(() => boolean) | undefined>;
}

export const ComposeWindow = ({ initial, onClose, onDone, closeRef }: Props) => {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (asDraft: boolean) => {
    setBusy(true);
    setError("");
    try {
      const compose = toCompose(draft, asDraft);
      await (draft.id ? api.updateDraft(draft.id, compose) : api.create(compose));
      onDone(asDraft ? "Draft saved" : "Message sent");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the message");
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void save(false);
  };

  const close = (): boolean => {
    const leave = JSON.stringify(draft) === JSON.stringify(initial) || window.confirm("Discard your changes?");
    if (leave) onClose();
    return leave;
  };

  useEffect(() => {
    if (!closeRef) return;
    closeRef.current = close;
    return () => {
      closeRef.current = undefined;
    };
  });

  const field = (name: "to" | "cc" | "subject", label: string) => (
    <input
      className="field"
      aria-label={label}
      placeholder={label}
      autoComplete="off"
      maxLength={name === "subject" ? 300 : 2000}
      value={draft[name]}
      onChange={(event) => setDraft({ ...draft, [name]: event.target.value })}
    />
  );

  return (
    <div
      role="dialog"
      aria-label="New message"
      className="animate-sheet fixed inset-x-2 bottom-2 z-30 max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-2xl border border-slate-700 bg-panel shadow-2xl shadow-black sm:left-auto sm:w-[34rem]"
    >
      <header className="flex items-center justify-between border-b border-line px-4 py-2">
        <h2 className="font-display text-xl">{draft.id ? "Edit draft" : "New message"}</h2>
        <button aria-label="Close" className="p-1 text-muted hover:text-white" onClick={close}>
          <Icon name="close" />
        </button>
      </header>
      <form onSubmit={submit} className="space-y-2 p-3">
        {field("to", "To")}
        {field("cc", "Cc")}
        {field("subject", "Subject")}
        <textarea
          className="field h-56 resize-none"
          aria-label="Message"
          placeholder="Write something..."
          maxLength={100000}
          value={draft.body}
          onChange={(event) => setDraft({ ...draft, body: event.target.value })}
        />
        {error && (
          <p role="alert" className="text-sm text-rose-300">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button className="primary" disabled={busy} aria-busy={busy}>
            {busy ? "Sending…" : "Send"}
          </button>
          <button type="button" className="ghost" disabled={busy} onClick={() => void save(true)}>
            Save draft
          </button>
        </div>
      </form>
    </div>
  );
};
