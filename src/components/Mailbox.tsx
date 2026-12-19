import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { api, isNetworkError } from "../api";
import { useOnline } from "../network";
import { isCached, readView, saveView } from "../offline";
import { branchIds } from "../labels";
import { BulkBar, type BulkAction } from "./BulkBar";
import { ActionSheet } from "./ActionSheet";
import type { RowAction } from "../rowActions";
import { emptyDraft, forward, fromMessage, replyTo, type Draft } from "../format";
import { syncPush } from "../push";
import { useBackLayers } from "../useBackLayers";
import { useEdgeSwipe } from "../useEdgeSwipe";
import { usePullToRefresh } from "../usePullToRefresh";
import type { Counts, Label, Message, Page, View } from "../types";
import { ComposeWindow } from "./ComposeWindow";
import { Icon } from "./Icon";
import { MessageList } from "./MessageList";
import { MessageView } from "./MessageView";
import { Sidebar } from "./Sidebar";
import { MessageSkeleton, Spinner } from "./Skeleton";

const LoadMore = ({ busy, onLoad }: { busy: boolean; onLoad: () => void }) => {
  const anchor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = anchor.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => entries[0]?.isIntersecting && onLoad(), {
      rootMargin: "240px",
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [onLoad]);

  return (
    <div ref={anchor} className="flex justify-center p-5 text-sm text-muted">
      {busy ? (
        <Spinner />
      ) : (
        <button className="ghost" onClick={onLoad}>
          Load older messages
        </button>
      )}
    </div>
  );
};

const emptyPage: Page = { items: [], total: 0, page: 1, pageSize: 50 };
const noCounts: Counts = { inbox: 0, starred: 0, sent: 0, drafts: 0, archive: 0, spam: 0, trash: 0, all: 0 };

export const Mailbox = ({ email, onLogout }: { email: string; onLogout: () => void }) => {
  const [view, setView] = useState<View>("inbox");
  const [label, setLabel] = useState<string>();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [page, setPage] = useState<Page>(emptyPage);
  const [counts, setCounts] = useState<Counts>(noCounts);
  const [labels, setLabels] = useState<Label[]>([]);
  const [open, setOpen] = useState<Message>();
  const [draft, setDraft] = useState<Draft>();
  const [sheet, setSheet] = useState<Message>();
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [menu, setMenu] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const online = useOnline();
  const request = useRef(0);
  const scroller = useRef<HTMLElement>(null);
  const closeCompose = useRef<() => boolean>(undefined);

  const report = useCallback((cause: unknown) => {
    setFailed(true);
    setNotice(cause instanceof Error ? cause.message : "Something went wrong");
  }, []);

  const inform = useCallback((text: string) => {
    setFailed(false);
    setNotice(text);
  }, []);

  const reload = useCallback(async () => {
    const current = ++request.current;
    try {
      const [pages, nextCounts, nextLabels] = await Promise.all([
        Promise.all(
          Array.from({ length: pageNumber }, (_, index) =>
            api.messages({ view, label, search: query, page: index + 1 }),
          ),
        ),
        api.counts(),
        api.labels(),
      ]);
      if (current !== request.current) return;
      const last = pages[pages.length - 1] as Page;
      setPage({ ...last, items: pages.flatMap((entry) => entry.items) });
      setCounts(nextCounts);
      setLabels(nextLabels);
      if (isCached(view, label, query)) {
        void saveView(view, { items: pages.flatMap((entry) => entry.items), labels: nextLabels, counts: nextCounts });
      }
    } catch (cause) {
      if (current !== request.current) return;
      if (!isNetworkError(cause)) return report(cause);
      const saved = isCached(view, label, query) ? await readView(view) : undefined;
      if (current !== request.current || !saved) return;
      setPage({ items: saved.items, total: saved.items.length, page: 1, pageSize: 50 });
      setCounts(saved.counts);
      setLabels(saved.labels);
    } finally {
      if (current === request.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [view, label, query, pageNumber, report]);

  useEffect(() => {
    void reload();
    const timer = window.setInterval(() => void reload(), online ? 30_000 : 10_000);
    return () => window.clearInterval(timer);
  }, [reload, online]);

  useEffect(() => {
    const back = () => void reload();
    window.addEventListener("online", back);
    return () => window.removeEventListener("online", back);
  }, [reload]);

  useEffect(() => {
    syncPush().catch(report);
  }, [report]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), failed ? 9_000 : 5_000);
    return () => window.clearTimeout(timer);
  }, [notice, failed]);

  const attempt = async (action: () => Promise<unknown>) => {
    if (!online) {
      report(new Error("You are offline. Reconnect to do that."));
      return;
    }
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
    setLoading(true);
    setOpen(undefined);
    setSelected([]);
    setSearch("");
    setQuery("");
    setMenu(false);
  };

  const openMessage = (message: Message) => {
    if (message.folder === "drafts") return setDraft(fromMessage(message));
    setOpen({ ...message, isRead: true });
    if (!message.isRead && online) void attempt(() => api.patch(message.id, { isRead: true }));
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
    if (!online) return report(new Error("You are offline. Search needs a connection."));
    setPageNumber(1);
    setOpen(undefined);
    setLoading(true);
    setQuery(search.trim());
  };

  const refresh = async () => {
    if (refreshing) return;
    if (!online) return report(new Error("You are offline. Reconnect to check for mail."));
    setRefreshing(true);
    try {
      const result = await api.sync();
      inform(
        !result.configured
          ? "Mail sync is not set up on the server"
          : result.imported
            ? `${result.imported} new message(s)`
            : "You are up to date",
      );
    } catch (cause) {
      report(cause);
    } finally {
      setRefreshing(false);
    }
    await reload();
  };

  const toggleStar = (message: Message) => {
    if (!online) return attempt(async () => undefined);
    const isStarred = !message.isStarred;
    const mark = (item: Message) => (item.id === message.id ? { ...item, isStarred } : item);
    setPage((current) => ({ ...current, items: current.items.map(mark) }));
    setOpen((current) => current && mark(current));
    return attempt(() => api.patch(message.id, { isStarred }));
  };

  const emptyTrash = () => {
    if (!window.confirm("Delete every message in the trash forever? This cannot be undone.")) return;
    void attempt(async () => {
      const { deleted } = await api.emptyTrash();
      inform(`${deleted} message(s) deleted forever`);
    });
  };

  const chosen = page.items.filter((message) => selected.includes(message.id));

  const runOn = (message: Message, action: RowAction): Promise<unknown> | undefined => {
    const { id } = message;
    switch (action) {
      case "delete":
        return api.remove(id);
      case "restore":
        return api.restore(id);
      case "archive":
        return message.folder === "drafts" ? undefined : api.patch(id, { folder: "archive" });
      case "spam":
        return message.folder === "drafts" ? undefined : api.patch(id, { folder: "spam" });
      case "inbox":
        return api.patch(id, { folder: "inbox" });
      case "read":
        return api.patch(id, { isRead: true });
      case "unread":
        return api.patch(id, { isRead: false });
      case "star":
        return api.patch(id, { isStarred: true });
      case "unstar":
        return api.patch(id, { isStarred: false });
      case "select":
        return undefined;
    }
  };

  const bulk = (action: BulkAction) =>
    attempt(async () => {
      await Promise.all(chosen.map((message) => runOn(message, action)));
      setSelected([]);
    });

  const rowAction = (message: Message, action: RowAction) => {
    setSheet(undefined);
    if (action === "select") {
      setSelected((current) => (current.includes(message.id) ? current : [...current, message.id]));
      return;
    }
    return attempt(async () => {
      await runOn(message, action);
    });
  };

  const setLabelOn = (message: Message, id: string, add: boolean) => {
    const others = message.labelIds.filter((value) => value !== id);
    return api.patch(message.id, { labelIds: add ? [...others, id] : others });
  };

  const createAndApply = (name: string, targets: Message[]) =>
    attempt(async () => {
      const created = await api.createLabel({ name, color: "midnight", parentId: null });
      const updated = await Promise.all(targets.map((message) => setLabelOn(message, created.id, true)));
      setOpen((current) => updated.find((message) => message.id === current?.id) ?? current);
    });

  const { pull, ready } = usePullToRefresh(scroller, () => void refresh(), !open && !refreshing);

  const goBack = useBackLayers(
    [Boolean(open), menu, Boolean(sheet), Boolean(draft)],
    [
      () => setOpen(undefined),
      () => setMenu(false),
      () => setSheet(undefined),
      () => closeCompose.current?.() ?? setDraft(undefined),
    ],
  );

  useEdgeSwipe(() => {
    if (!goBack() && (view !== "inbox" || label)) select("inbox");
  });

  const hasMore = page.items.length < page.total;

  const loadMore = useCallback(() => {
    if (loadingMore) return;
    setLoadingMore(true);
    setPageNumber((current) => current + 1);
  }, [loadingMore]);

  return (
    <div className="flex h-dvh flex-col pb-[env(safe-area-inset-bottom)]">
      <header className="flex items-center gap-2 border-b border-line bg-panel/70 px-3 py-2 md:gap-4 md:px-5">
        <button aria-label="Menu" className="p-2 md:hidden" onClick={() => setMenu(!menu)}>
          <Icon name="menu" />
        </button>
        <div className="hidden items-center gap-2 sm:flex md:w-52">
          <img src="/icons/icon-192.png" alt="" className="h-10 w-10 animate-float mix-blend-screen" />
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
        <button aria-label="Refresh" aria-busy={refreshing} className="ghost" disabled={refreshing} onClick={() => void refresh()}>
          <Icon name="refresh" className={refreshing ? "animate-spin" : ""} />
        </button>
      </header>
      {!online && (
        <p role="status" className="border-b border-line bg-raised px-4 py-1.5 text-center text-xs text-muted">
          You are offline. Changes and new mail need a connection.
        </p>
      )}
      <div className="relative flex min-h-0 flex-1">
        {menu && (
          <button
            aria-label="Close menu"
            className="fixed inset-0 z-10 bg-black/60 backdrop-blur-[1px] md:hidden"
            onClick={() => setMenu(false)}
          />
        )}
        <aside
          className={`${menu ? "block" : "hidden"} absolute inset-y-0 left-0 z-20 w-60 border-r border-line bg-night md:static md:block md:border-0 md:bg-transparent`}
        >
          <Sidebar
            view={view}
            label={label}
            counts={counts}
            onSignOut={onLogout}
            labels={labels}
            onSelect={select}
            onCompose={() => {
              if (!online) return report(new Error("You are offline. Reconnect to write a message."));
              setDraft(emptyDraft);
              setMenu(false);
            }}
            onCreateLabel={(input) => attempt(() => api.createLabel(input))}
            onUpdateLabel={(id, input) => attempt(() => api.updateLabel(id, input))}
            onRulesChange={() => void reload()}
            onDeleteLabel={(entry) => {
              const branch = branchIds(labels, entry.id);
              const nested = branch.length > 1 ? ` and its ${branch.length - 1} sublabel(s)` : "";
              if (!window.confirm(`Delete the label "${entry.name}"${nested}? Messages are kept.`)) return;
              if (label && branch.includes(label)) select("inbox");
              void attempt(() => api.deleteLabel(entry.id));
            }}
          />
        </aside>
        <main
          ref={scroller}
          className="relative min-w-0 flex-1 overflow-y-auto border-line bg-panel/60 md:mr-3 md:mb-3 md:rounded-2xl md:border"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none flex items-end justify-center overflow-hidden text-xs text-muted transition-[height] duration-150"
            style={{ height: refreshing ? 44 : pull }}
          >
            <span className="pb-2">{refreshing ? <Spinner /> : ready ? "Release to refresh" : pull > 8 ? "Pull to refresh" : ""}</span>
          </div>
          {open ? (
            <MessageView
              message={open}
              labels={labels}
              onBack={() => setOpen(undefined)}
              onReply={() => setDraft(replyTo(open))}
              onForward={() => setDraft(forward(open))}
              onMove={(folder) => void leave(() => api.patch(open.id, { folder }))}
              onRestore={() => void leave(() => api.restore(open.id))}
              onDelete={() => void leave(() => api.remove(open.id))}
              onStar={() => void toggleStar(open)}
              onUnread={() => void leave(() => api.patch(open.id, { isRead: false }))}
              onToggleLabel={(id) => void patchOpen({
                labelIds: open.labelIds.includes(id)
                  ? open.labelIds.filter((value) => value !== id)
                  : [...open.labelIds, id],
              })}
              onCreateLabel={(name) => void createAndApply(name, [open])}
            />
          ) : (
            <>
              {page.items.length > 0 && (
                <BulkBar
                  view={view}
                  messages={page.items}
                  selected={chosen}
                  labels={labels}
                  onSelect={setSelected}
                  onAction={(action) => void bulk(action)}
                  onToggleLabel={(id, add) =>
                    void attempt(() => Promise.all(chosen.map((message) => setLabelOn(message, id, add))))
                  }
                  onCreateLabel={(name) => void createAndApply(name, chosen)}
                />
              )}
              {view === "trash" && page.items.length > 0 && (
                <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2 text-xs text-muted">
                  <span>Restore a message to put it back where it was. Delete forever cannot be undone.</span>
                  <button className="ghost shrink-0" onClick={emptyTrash}>
                    Empty trash
                  </button>
                </div>
              )}
              {!online && !isCached(view, label, query) ? (
                <section className="animate-rise flex flex-col items-center gap-4 px-6 py-20 text-center">
                  <Icon name="offline" className="h-10 w-10 animate-float text-muted" />
                  <h2 className="font-display text-2xl">This section needs a connection</h2>
                  <p className="max-w-sm text-sm text-muted">
                    Only your inbox and drafts, as you last saw them, are kept for offline reading. Everything else comes back when you are
                    online again.
                  </p>
                  <button className="ghost" onClick={() => select("inbox")}>
                    Back to inbox
                  </button>
                </section>
              ) : loading ? (
                <MessageSkeleton />
              ) : (
                <MessageList
                  view={view}
                  messages={page.items}
                  labels={labels}
                  selected={selected}
                  onSelect={setSelected}
                  onOpen={openMessage}
                  onStar={(message) => void toggleStar(message)}
                onAct={rowAction}
                onMenu={setSheet}
                />
              )}
              {hasMore && online && <LoadMore busy={loadingMore} onLoad={loadMore} />}
            </>
          )}
        </main>
      </div>
      {sheet && <ActionSheet message={sheet} onPick={(action) => void rowAction(sheet, action)} onClose={() => setSheet(undefined)} />}
      {draft && (
        <ComposeWindow
          key={draft.id ?? draft.subject}
          initial={draft}
          closeRef={closeCompose}
          onClose={() => setDraft(undefined)}
          onDone={(message) => {
            setDraft(undefined);
            inform(message);
            void reload();
          }}
        />
      )}
      <p
        role={failed ? "alert" : "status"}
        className={`fixed bottom-4 left-4 z-40 rounded-xl border px-4 py-2 text-sm ${failed ? "border-red-400/50 bg-danger text-white" : "border-line bg-raised"} ${notice ? "animate-rise" : "sr-only"}`}
      >
        {notice}
      </p>
    </div>
  );
};
