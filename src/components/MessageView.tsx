import { colorClasses } from "../format";
import type { Folder, Label, Message } from "../types";
import { Icon } from "./Icon";

interface Props {
  message: Message;
  labels: Label[];
  onBack: () => void;
  onReply: () => void;
  onForward: () => void;
  onMove: (folder: Folder) => void;
  onDelete: () => void;
  onStar: () => void;
  onUnread: () => void;
  onToggleLabel: (id: string) => void;
}

export const MessageView = (props: Props) => {
  const { message, labels } = props;
  const restorable = ["archive", "spam", "trash"].includes(message.folder);

  return (
    <article className="p-4 md:p-8">
      <div className="mb-6 flex flex-wrap gap-2">
        <button className="ghost flex items-center gap-2" onClick={props.onBack}>
          <Icon name="back" />
          Back
        </button>
        {restorable ? (
          <button className="ghost" onClick={() => props.onMove("inbox")}>
            Restore
          </button>
        ) : (
          <>
            <button className="ghost" onClick={() => props.onMove("archive")}>
              Archive
            </button>
            <button className="ghost" onClick={() => props.onMove("spam")}>
              Report spam
            </button>
          </>
        )}
        <button className="ghost" onClick={props.onDelete}>
          {message.folder === "trash" ? "Delete forever" : "Delete"}
        </button>
        <button className="ghost" onClick={props.onUnread}>
          Mark unread
        </button>
      </div>
      <div className="flex items-start gap-3">
        <h2 className="flex-1 font-display text-3xl font-semibold break-words">{message.subject || "(no subject)"}</h2>
        <button
          aria-label={message.isStarred ? "Remove star" : "Add star"}
          className="p-2 text-white"
          onClick={props.onStar}
        >
          <Icon name="star" filled={message.isStarred} />
        </button>
      </div>
      <p className="mt-3 text-sm break-words">{message.from}</p>
      <p className="text-xs break-words text-muted">
        to {message.to.join(", ")}
        {message.cc.length > 0 && ` · cc ${message.cc.join(", ")}`} · {new Date(message.date).toLocaleString("en-GB")}
      </p>
      {labels.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Message labels">
          {labels.map((label) => {
            const active = message.labelIds.includes(label.id);
            return (
              <button
                key={label.id}
                aria-pressed={active}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                  active ? `border-white/40 text-white ${colorClasses[label.color]}` : "border-line text-muted"
                }`}
                onClick={() => props.onToggleLabel(label.id)}
              >
                {label.name}
              </button>
            );
          })}
        </div>
      )}
      <div className="mt-6 border-t border-line pt-6 text-sm leading-7 break-words whitespace-pre-wrap text-slate-200">
        {message.body}
      </div>
      <div className="mt-8 flex gap-2">
        <button className="primary" onClick={props.onReply}>
          Reply
        </button>
        <button className="ghost" onClick={props.onForward}>
          Forward
        </button>
      </div>
    </article>
  );
};
