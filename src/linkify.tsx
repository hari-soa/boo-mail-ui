import type { ReactNode } from "react";

const pattern = /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g;
const trailing = /[.,;:!?)\]}>]+$/;

const shorten = (text: string): string => (text.length > 60 ? `${text.slice(0, 57)}…` : text);

const target = (text: string): string | undefined => {
  if (text.includes("@") && !/^(https?:\/\/|www\.)/.test(text)) return `mailto:${text}`;
  const href = text.startsWith("www.") ? `https://${text}` : text;
  return URL.canParse(href) && /^https?:$/.test(new URL(href).protocol) ? href : undefined;
};

export const linkify = (text: string): ReactNode[] =>
  text.split(pattern).map((part, index) => {
    if (index % 2 === 0) return part;
    const [tail = ""] = trailing.exec(part) ?? [];
    const visible = tail ? part.slice(0, -tail.length) : part;
    const href = target(visible);
    if (!href) return part;
    return (
      <span key={index}>
        <a
          href={href}
          target={href.startsWith("mailto:") ? undefined : "_blank"}
          rel="noopener noreferrer nofollow"
          title={visible}
          className="text-sky-300 underline decoration-sky-300/40 underline-offset-2 hover:text-sky-200 hover:decoration-sky-200"
        >
          {shorten(visible)}
        </a>
        {tail}
      </span>
    );
  });
