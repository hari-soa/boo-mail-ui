import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../api";
import { emptyDraft, forward, fromMessage, replyTo, type Draft } from "../format";
import type { Color, Counts, Label, Message, Page, View } from "../types";
import { ComposeWindow } from "./ComposeWindow";
import { Icon } from "./Icon";
import { MessageList } from "./MessageList";
import { MessageView } from "./MessageView";
import { NotificationToggle } from "./NotificationToggle";
import { Sidebar } from "./Sidebar";

const emptyPage: Page = { items: [], total: 0, page: 1, pageSize: 50 };

export const Mailbox = ({ email, onLogout }: { email: string; onLogout: () => void }) => {
  const [view, setView] = useState<View>("inbox");
  const [label, setLabel] = useState<string>();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [page, setPage] = useState<Page>(emptyPage);
  const [counts, setCounts] = useState<Counts>({ inbox: 0, drafts: 0, spam: 0 });
  const [labels, setLabels] = useState<Label[]>([]);
  const [open, setOpen] = useState<Message>();
  const [draft, setDraft] = useState<Draft>();
  const [notice, setNotice] = useState("");
  const [menu, setMenu] = useState(false);
  const request = useRef(0);

  const report = useCallback((cause: unknown) => {
    setNotice(cause instanceof Error ? cause.message : "Something went wrong");
  }, []);

  const reload = useCallback(async () => {
    const current = ++request.current;
    try {
      const [nextPage, nextCounts, nextLabels] = await Promise.all([
        api.messages({ view, label, search: query, page: pageNumber }),
        api.counts(),
        api.labels(),
      ]);
      if (current !== request.current) return;
      setPage(nextPage);
      setCounts(nextCounts);
      setLabels(nextLabels);
    } catch (cause) {
      report(cause);
    }
  }, [view, label, query, pageNumber, report]);

  useEffect(() => {
    void reload();
    const timer = window.setInterval(() => void reload(), 30_000);
    return () => window.clearInterval(timer);
  }, [reload]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5_000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const attempt = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (cause) {
      report(cause);
    }
    await reload();
  };

  const select = (nextView: View, nextLabel?: string) => {
    setView(nextView);
    setLabel(nextLabel);
    setPageNumber(1);
    setPage(emptyPage);
    setOpen(undefined);
    setSearch("");
    setQuery("");
    setMenu(false);
  };

  const openMessage = (message: Message) => {
    if (message.folder === "drafts") return setDraft(fromMessage(message));
    setOpen({ ...message, isRead: true });
    if (!message.isRead) void attempt(() => api.patch(message.id, { isRead: true }));
  };

  const patchOpen = (changes: Partial<Message>) =>
    attempt(async () => setOpen(await api.patch((open as Message).id, changes)));

  const leave = (action: () => Promise<unknown>) =>
    attempt(async () => {
      await action();
      setOpen(undefined);
    });

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setPageNumber(1);
    setOpen(undefined);
    setQuery(search.trim());
  };

  const refresh = () =>
    attempt(async () => {
      const result = await api.sync();
      if (result.imported) setNotice(`${result.imported} new message(s)`);
    });

  const pages = Math.max(1, Math.ceil(page.total / page.pageSize));

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center gap-2 border-b border-line bg-panel/70 px-3 py-2 md:gap-4 md:px-5">
        <button aria-label="Menu" className="p-2 md:hidden" onClick={() => setMenu(!menu)}>
          <Icon name="menu" />
        </button>
        <div className="hidden items-center gap-2 sm:flex md:w-52">
          <img src="/icons/icon-192.png" alt="" className="h-10 w-10 mix-blend-screen" />
          <h1 className="font-display text-3xl font-semibold tracking-wide">BooMail</h1>
        </div>
        <form role="search" onSubmit={submitSearch} className="flex max-w-2xl flex-1 items-center gap-2">
          <input
            className="field"
            type="search"
            aria-label="Search mail"
            placeholder="Search mail"
            maxLength={100}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button aria-label="Search" className="ghost">
            <Icon name="search" />
          </button>
        </form>
        <span className="ml-auto hidden truncate text-xs text-muted lg:block">{email}</span>
        <NotificationToggle onNotice={setNotice} />
        <button aria-label="Refresh" className="ghost" onClick={() => void refresh()}>
          <Icon name="refresh" />
        </button>
        <button aria-label="Sign out" className="ghost" onClick={onLogout}>
          <Icon name="logout" />
        </button>
      </header>
      <div className="relative flex min-h-0 flex-1">
        <aside
          className={`${menu ? "block" : "hidden"} absolute inset-y-0 left-0 z-20 w-60 border-r border-line bg-night md:static md:block md:border-0 md:bg-transparent`}
        >
          <Sidebar
            view={view}
            label={label}
            counts={counts}
            labels={labels}
            onSelect={select}
            onCompose={() => {
              setDraft(emptyDraft);
              setMenu(false);
            }}
            onCreateLabel={(name: string, color: Color) => attempt(() => api.createLabel(name, color))}
            onDeleteLabel={(entry) => {
              if (!window.confirm(`Delete the label "${entry.name}"?`)) return;
              if (label === entry.id) select("inbox");
              void attempt(() => api.deleteLabel(entry.id));
            }}
          />
        </aside>
        <main className="min-w-0 flex-1 overflow-y-auto border-line bg-panel/60 md:mr-3 md:mb-3 md:rounded-2xl md:border">
          {open ? (
            <MessageView
              message={open}
              labels={labels}
              onBack={() => setOpen(undefined)}
              onReply={() => setDraft(replyTo(open))}
              onForward={() => setDraft(forward(open))}
              onMove={(folder) => void leave(() => api.patch(open.id, { folder }))}
              onDelete={() => void leave(() => api.remove(open.id))}
              onStar={() => void patchOpen({ isStarred: !open.isStarred })}
              onUnread={() => void leave(() => api.patch(open.id, { isRead: false }))}
              onToggleLabel={(id) =>
                void patchOpen({
                  labelIds: open.labelIds.includes(id)
                    ? open.labelIds.filter((value) => value !== id)
                    : [...open.labelIds, id],
                })
              }
            />
          ) : (
            <>
              <MessageList
                messages={page.items}
                labels={labels}
                onOpen={openMessage}
                onStar={(message) => void attempt(() => api.patch(message.id, { isStarred: !message.isStarred }))}
              />
              {pages > 1 && (
                <div className="flex items-center justify-center gap-4 p-4 text-sm text-muted">
                  <button className="ghost" disabled={pageNumber <= 1} onClick={() => setPageNumber(pageNumber - 1)}>
                    Newer
                  </button>
                  {pageNumber} / {pages}
                  <button className="ghost" disabled={pageNumber >= pages} onClick={() => setPageNumber(pageNumber + 1)}>
                    Older
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
      {draft && (
        <ComposeWindow
          key={draft.id ?? draft.subject}
          initial={draft}
          onClose={() => setDraft(undefined)}
          onDone={(message) => {
            setDraft(undefined);
            setNotice(message);
            void reload();
          }}
        />
      )}
      <p
        role="status"
        className={`fixed bottom-4 left-4 z-40 rounded-xl border border-line bg-raised px-4 py-2 text-sm ${notice ? "" : "sr-only"}`}
      >
        {notice}
      </p>
    </div>
  );
};
