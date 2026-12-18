import { useState, type FormEvent } from "react";
import { api } from "../api";
import type { Label } from "../types";
import { Icon } from "./Icon";

interface Props {
  label: Label;
  onChange: () => void;
}

export const RuleEditor = ({ label, onChange }: Props) => {
  const [kind, setKind] = useState<"sender" | "keyword">("sender");
  const [pattern, setPattern] = useState("");
  const [message, setMessage] = useState("");

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (!pattern.trim()) return;
    try {
      const rule = await api.addRule(label.id, { kind, pattern });
      setPattern("");
      setMessage(`Rule added, ${rule.applied} message(s) labeled`);
      onChange();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Something went wrong");
    }
  };

  const remove = async (ruleId: string) => {
    try {
      await api.deleteRule(label.id, ruleId);
      setMessage("");
      onChange();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Something went wrong");
    }
  };

  return (
    <section aria-label={`Rules for ${label.name}`} className="space-y-2 border-t border-line pt-3">
      <h3 className="text-xs text-muted">Label incoming mail automatically</h3>
      <ul className="space-y-1">
        {label.rules.map((rule) => (
          <li key={rule.id} className="flex items-center gap-2 text-xs text-slate-300">
            <span className="shrink-0 text-muted">{rule.kind === "sender" ? "From" : "Contains"}</span>
            <span className="flex-1 truncate" title={rule.pattern}>
              {rule.pattern}
            </span>
            {rule.builtin ? (
              <span className="text-muted">fixed</span>
            ) : (
              <button
                type="button"
                aria-label={`Remove rule ${rule.pattern}`}
                className="text-muted hover:text-white"
                onClick={() => void remove(rule.id)}
              >
                <Icon name="close" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="space-y-2">
        <select
          className="field"
          aria-label="Rule type"
          value={kind}
          onChange={(event) => setKind(event.target.value as "sender" | "keyword")}
        >
          <option value="sender">Sender address or domain</option>
          <option value="keyword">Keyword in subject or text</option>
        </select>
        <input
          className="field"
          aria-label="Rule value"
          placeholder={kind === "sender" ? "news@example.com or example.com" : "invoice"}
          maxLength={100}
          value={pattern}
          onChange={(event) => setPattern(event.target.value)}
        />
        <button className="ghost w-full">Add rule</button>
      </form>
      {message && (
        <p role="status" className="text-xs text-muted">
          {message}
        </p>
      )}
    </section>
  );
};
