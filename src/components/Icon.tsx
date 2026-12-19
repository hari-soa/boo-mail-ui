const paths = {
  inbox: "M4 4h16v16H4z M4 14h5l1.5 2.5h3L15 14h5",
  star: "M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 3 1.1-6.2L3 9.7l6.2-.9z",
  sent: "M21 3L3 10.5l7 3 3 7z M10 13.5L21 3",
  drafts: "M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4",
  archive: "M4 8h16v12H4z M3 4h18v4H3z M10 12h4",
  spam: "M12 3l10 18H2z M12 10v5 M12 18v.01",
  trash: "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13",
  all: "M3 6h18v12H3z M3 7l9 7 9-7",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M16 16l5 5",
  refresh: "M20 11a8 8 0 1 0-2.3 6.7 M20 4v7h-7",
  menu: "M4 7h16 M4 12h16 M4 17h16",
  back: "M19 12H5 M11 6l-6 6 6 6",
  close: "M6 6l12 12 M18 6L6 18",
  plus: "M12 5v14 M5 12h14",
  mail: "M3 6h18v12H3z M3 7l9 7 9-7",
  mailOpen: "M3 10l9-6 9 6v10H3z M3 10l9 6 9-6",
  undo: "M9 14L4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-3",
  tag: "M3 12V4h8l10 10-8 8z M7.5 8.5v.01",
  reply: "M9 14L4 9l5-5 M4 9h9a7 7 0 0 1 7 7v2",
  forward: "M15 14l5-5-5-5 M20 9h-9a7 7 0 0 0-7 7v2",
  check: "M5 12l5 5 9-10",
  offline: "M2 8.8a15 15 0 0 1 20 0 M5.5 12.5a10 10 0 0 1 13 0 M9 16a5 5 0 0 1 6 0 M12 19.5v.01 M3 3l18 18",
  select: "M4 4h16v16H4z M8 12l3 3 5-6",
};

export type IconName = keyof typeof paths;

export const Icon = ({ name, filled = false, className = "" }: { name: IconName; filled?: boolean; className?: string }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    className={`h-4.5 w-4.5 shrink-0 ${className}`}
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={paths[name]} />
  </svg>
);
