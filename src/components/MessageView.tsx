import { labelTree } from "../labels";
import { linkify } from "../linkify";
import type { Folder, Label, Message } from "../types";
import { ActionButton } from "./ActionButton";
import { Icon } from "./Icon";
import { LabelChip } from "./LabelChip";
import { LabelMenu } from "./LabelMenu";

interface Props {
  message: Message;
  labels: Label[];
  onBack: () => void;
  onReply: () => void;
  onForward: () => void;
  onMove: (folder: Folder) => void;
  onRestore: () => void;
  onDelete: () => void;
  onStar: () => void;
  onUnread: () => void;
  onToggleLabel: (id: string) => void;
  onCreateLabel: (name: string) => void;
}

export const MessageView = (props: Props) => {
  const { message, labels } = props;
  const restorable = ["archive", "spam", "trash"].includes(message.folder);

  return (
    <article className="animate-rise p-4 md:p-8">
      <div className="mb-6 flex flex-wrap gap-2">
        <ActionButton icon="back" label="Back" onClick={props.onBack} />
        {restorable ? (
          <ActionButton
            icon="undo"
            label="Restore"
            onClick={message.folder === "trash" ? props.onRestore : () => props.onMove("inbox")}
          />
        ) : (
          <>
            <ActionButton icon="archive" label="Archive" onClick={() => props.onMove("archive")} />
            <ActionButton icon="spam" label="Report spam" onClick={() => props.onMove("spam")} />
          </>
        )}
        <ActionButton
          icon="trash"
          label={message.folder === "trash" ? "Delete forever" : "Delete"}
          tone="danger"
          onClick={props.onDelete}
        />
        <ActionButton icon="mail" label="Mark unread" onClick={props.onUnread} />
        <LabelMenu
          labels={labels}
          applied={[message.labelIds]}
          onToggle={props.onToggleLabel}
          onCreate={props.onCreateLabel}
        />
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
      {message.labelIds.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Message labels">
          {labelTree(labels)
            .filter((node) => message.labelIds.includes(node.label.id))
            .map((node) => (
              <LabelChip
                key={node.label.id}
                label={node.label}
                name={node.path}
                onRemove={() => props.onToggleLabel(node.label.id)}
              />
            ))}
        </div>
      )}
      <div className="mt-6 border-t border-line pt-6 text-sm leading-7 break-words whitespace-pre-wrap text-slate-200">
        {linkify(message.body)}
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
