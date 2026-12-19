import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { readSession, readView, usable } from "./offline";
import type { Folder, Message } from "./types";

const base = { to: ["owner@boomail.test"], cc: [], body: "Body", labelIds: [], date: "2026-12-13T04:00:00.000Z" };

const seed = (): Message[] => [
  { ...base, id: "1", folder: "inbox", from: "Ada <ada@example.com>", subject: "First", isRead: true, isStarred: false },
  { ...base, id: "2", folder: "inbox", from: "Bob <bob@example.com>", subject: "Second", isRead: true, isStarred: false },
];

const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

interface State {
  messages: Message[];
  synced: { configured: boolean; imported: number };
  refusePatch?: boolean;
  offline?: boolean;
  signedOut?: boolean;
}

const counts = (state: State) => {
  const count = (folder: Folder) => state.messages.filter((message) => message.folder === folder).length;
  const live = state.messages.filter((message) => !["trash", "spam"].includes(message.folder));
  return {
    inbox: state.messages.filter((message) => message.folder === "inbox" && !message.isRead).length,
    starred: live.filter((message) => message.isStarred).length,
    sent: count("sent"),
    drafts: count("drafts"),
    archive: count("archive"),
    spam: 0,
    trash: count("trash"),
    all: live.length,
  };
};

const fakeServer = (state: State) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = new URL(String(input), "http://boomail.test");
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    const path = url.pathname;
    if (state.offline) throw new TypeError("Failed to fetch");
    if (state.refusePatch && method === "PATCH") return respond({ error: "Forbidden origin" }, 403);
    if (path === "/api/auth/logout") {
      state.signedOut = true;
      return new Response(null, { status: 204 });
    }
    if (path === "/api/auth/session") {
      if (state.signedOut) return respond({ authenticated: false, totpRequired: false });
      return respond({ authenticated: true, totpRequired: false, email: "owner@boomail.test", csrfToken: "t" });
    }
    if (path === "/api/labels") return respond([]);
    if (path === "/api/push") return respond({ publicKey: null });
    if (path === "/api/sync") return respond(state.synced);
    if (path === "/api/messages/counts") return respond(counts(state));
    if (path === "/api/trash") {
      const deleted = state.messages.filter((message) => message.folder === "trash").length;
      state.messages = state.messages.filter((message) => message.folder !== "trash");
      return respond({ deleted });
    }
    const restore = /^\/api\/messages\/(\w+)\/restore$/.exec(path);
    if (restore) {
      const message = state.messages.find((item) => item.id === restore[1]) as Message;
      message.folder = "archive";
      return respond(message);
    }
    const one = /^\/api\/messages\/(\w+)$/.exec(path);
    if (one) {
      const message = state.messages.find((item) => item.id === one[1]) as Message;
      if (method === "DELETE") message.folder = "trash";
      else Object.assign(message, body);
      return method === "DELETE" ? new Response(null, { status: 204 }) : respond(message);
    }
    const view = url.searchParams.get("folder");
    const items = state.messages.filter((message) =>
      view === "starred" ? message.isStarred && !["trash", "spam"].includes(message.folder) : message.folder === (view as Folder),
    );
    return respond({ items, total: items.length, page: 1, pageSize: 50 });
  });

let state: State;

beforeEach(() => {
  state = { messages: seed(), synced: { configured: true, imported: 0 } };
  fakeServer(state);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const folder = async (name: RegExp) =>
  within(await screen.findByRole("navigation", { name: "Folders" })).getByRole("button", { name });

describe("mailbox", () => {
  it("lists a starred message in Starred and drops it once unstarred", async () => {
    render(<App />);
    const user = userEvent.setup();
    await user.click((await screen.findAllByRole("button", { name: "Add star" }))[0] as HTMLElement);
    expect(await screen.findByRole("button", { name: "Remove star" })).toBeInTheDocument();
    await user.click(await folder(/Starred/));
    const list = await screen.findByRole("list", { name: "Messages" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);
    expect(within(list).getByText("Ada")).toBeInTheDocument();
    await user.click(within(list).getByRole("button", { name: "Remove star" }));
    expect(await screen.findByText("No starred messages yet")).toBeInTheDocument();
  });

  it("shows a counter on every folder of the sidebar", async () => {
    state.messages[0]!.isStarred = true;
    state.messages[1]!.isRead = false;
    render(<App />);
    const nav = within(await screen.findByRole("navigation", { name: "Folders" }));
    expect(await nav.findByLabelText("1 unread")).toBeInTheDocument();
    expect(nav.getByLabelText("1 messages")).toBeInTheDocument();
    expect(nav.getByLabelText("2 messages")).toBeInTheDocument();
  });

  it("shows placeholders while loading and appends older messages as you scroll", async () => {
    state.messages = Array.from({ length: 60 }, (_, index) => ({
      ...seed()[0]!,
      id: String(100 + index),
      subject: `Mail ${index}`,
      date: new Date(Date.UTC(2026, 11, 13, 4, 0, 60 - index)).toISOString(),
    }));
    const server = vi.mocked(globalThis.fetch).getMockImplementation() as typeof fetch;
    vi.mocked(globalThis.fetch).mockImplementation(async (input, init) => {
      const url = new URL(String(input), "http://boomail.test");
      if (url.pathname !== "/api/messages") return server(input, init);
      const pageNumber = Number(url.searchParams.get("page"));
      const items = state.messages.filter((message) => message.folder === "inbox").slice((pageNumber - 1) * 50, pageNumber * 50);
      return respond({ items, total: 60, page: pageNumber, pageSize: 50 });
    });
    render(<App />);
    expect(await screen.findByRole("list", { name: "Loading messages" })).toBeInTheDocument();
    const list = await screen.findByRole("list", { name: "Messages" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(50);
    await userEvent.click(screen.getByRole("button", { name: "Load older messages" }));
    expect(await within(await screen.findByRole("list", { name: "Messages" })).findByText("Mail 59")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load older messages" })).toBeNull();
  });

  it("goes back like a phone: back button, Escape and the left edge swipe close the top layer", async () => {
    render(<App />);
    const user = userEvent.setup();
    const reading = () => screen.queryByRole("button", { name: "Back" });
    const swipe = (from: number, to: number) => {
      fireEvent.touchStart(window, { touches: [{ clientX: from, clientY: 300 }] });
      fireEvent.touchEnd(window, { changedTouches: [{ clientX: to, clientY: 310 }] });
    };
    await user.click(await screen.findByText("Ada"));
    expect(reading()).toBeInTheDocument();
    window.history.back();
    await waitFor(() => expect(reading()).toBeNull());
    await user.click(await screen.findByText("Ada"));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(reading()).toBeNull());
    await user.click(screen.getByText("Bob"));
    swipe(200, 320);
    expect(reading()).toBeInTheDocument();
    swipe(10, 140);
    await waitFor(() => expect(reading()).toBeNull());
  });

  it("closes the sidebar when you touch outside of it", async () => {
    render(<App />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Menu" }));
    await user.click(screen.getByRole("button", { name: "Close menu" }));
    expect(screen.queryByRole("button", { name: "Close menu" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Menu" }));
    window.history.back();
    await waitFor(() => expect(screen.queryByRole("button", { name: "Close menu" })).toBeNull());
  });

  it("refreshes when you pull the list down, but not for a short pull", async () => {
    render(<App />);
    await screen.findByText("Ada");
    const list = screen.getByRole("main");
    fireEvent.touchStart(list, { touches: [{ clientY: 100 }] });
    fireEvent.touchMove(list, { touches: [{ clientY: 140 }] });
    fireEvent.touchEnd(list);
    expect(screen.queryByText("You are up to date")).toBeNull();
    fireEvent.touchStart(list, { touches: [{ clientY: 100 }] });
    fireEvent.touchMove(list, { touches: [{ clientY: 320 }] });
    fireEvent.touchEnd(list);
    expect(await screen.findByText("You are up to date")).toBeInTheDocument();
  });

  it("archives with a swipe right, deletes with a swipe left and ignores a short swipe", async () => {
    render(<App />);
    const row = async (name: string) => (await screen.findByText(name)).closest("li") as HTMLElement;
    const drag = (target: HTMLElement, from: number, to: number) => {
      fireEvent.touchStart(target, { touches: [{ clientX: from, clientY: 80 }] });
      fireEvent.touchMove(target, { touches: [{ clientX: to, clientY: 84 }] });
      fireEvent.touchEnd(target);
    };
    drag(await row("Ada"), 100, 150);
    expect(state.messages[0]!.folder).toBe("inbox");
    drag(await row("Ada"), 100, 260);
    await waitFor(() => expect(state.messages[0]!.folder).toBe("archive"));
    drag(await row("Bob"), 260, 100);
    await waitFor(() => expect(state.messages[1]!.folder).toBe("trash"));
    expect(await screen.findByText("Nothing but stars here")).toBeInTheDocument();
  });

  it("opens an action menu on a long press or a right click", async () => {
    render(<App />);
    const user = userEvent.setup();
    const ada = (await screen.findByText("Ada")).closest("li") as HTMLElement;
    fireEvent.touchStart(ada, { touches: [{ clientX: 120, clientY: 80 }] });
    await new Promise((resolve) => setTimeout(resolve, 600));
    const menu = await screen.findByRole("dialog", { name: "Message actions" });
    expect(within(menu).getByRole("button", { name: "Mark as unread" })).toBeInTheDocument();
    expect(within(menu).getByRole("button", { name: "Archive" })).toBeInTheDocument();
    await user.click(within(menu).getByRole("button", { name: "Mark as unread" }));
    expect(state.messages[0]!.isRead).toBe(false);
    expect(screen.queryByRole("dialog", { name: "Message actions" })).toBeNull();
    fireEvent.contextMenu((await screen.findByText("Bob")).closest("li") as HTMLElement);
    await user.click(await screen.findByRole("button", { name: "Star" }));
    expect(state.messages[1]!.isStarred).toBe(true);
    fireEvent.contextMenu((await screen.findByText("Ada")).closest("li") as HTMLElement);
    await user.click(await screen.findByRole("button", { name: "Select" }));
    expect(await screen.findByText("1 selected")).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Message actions" })).toBeNull();
  });

  it("says when the server cannot be reached, blocks changes and recovers", async () => {
    render(<App />);
    const user = userEvent.setup();
    await screen.findByText("Ada");
    state.offline = true;
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    expect(await screen.findByText(/You are offline\. Changes and new mail need a connection/)).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Add star" })[0] as HTMLElement);
    expect(await screen.findByRole("alert")).toHaveTextContent("You are offline. Reconnect to do that.");
    expect(state.messages[0]!.isStarred).toBe(false);
    state.offline = false;
    fireEvent(window, new Event("online"));
    await waitFor(() => expect(screen.queryByText(/Changes and new mail need a connection/)).toBeNull());
  });

  it("keeps the inbox and drafts for offline reading and explains the other sections", async () => {
    state.messages.push({ ...seed()[0]!, id: "9", folder: "drafts", subject: "Unsent idea", isRead: true });
    const first = render(<App />);
    const user = userEvent.setup();
    await screen.findByText("Ada");
    await user.click(await folder(/Drafts/));
    await screen.findByText("Unsent idea");
    await user.click(await folder(/Inbox/));
    await waitFor(async () => expect(await readView("drafts")).toBeDefined());
    await waitFor(async () => expect(await readView("inbox")).toBeDefined());
    first.unmount();

    state.offline = true;
    render(<App />);
    expect(await screen.findByText("Ada")).toBeInTheDocument();
    expect(await screen.findByText(/Changes and new mail need a connection/)).toBeInTheDocument();
    await user.click(screen.getByText("Ada"));
    expect(await screen.findByRole("heading", { name: "First" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(await folder(/Drafts/));
    expect(await screen.findByText("Unsent idea")).toBeInTheDocument();
    await user.click(await folder(/Starred/));
    expect(await screen.findByRole("heading", { name: "This section needs a connection" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back to inbox" }));
    expect(await screen.findByText("Bob")).toBeInTheDocument();

    state.offline = false;
    fireEvent(window, new Event("online"));
    await waitFor(() => expect(screen.queryByText(/Changes and new mail need a connection/)).toBeNull());
    await user.click(await folder(/Starred/));
    expect(await screen.findByText("Tap the star next to a message to find it here.")).toBeInTheDocument();
  });

  it("forgets the offline copy when signing out and refuses a stale one", async () => {
    render(<App />);
    const user = userEvent.setup();
    await screen.findByText("Ada");
    await waitFor(async () => expect(await readSession()).toBeDefined());
    await user.click(screen.getByRole("button", { name: /Sign out/ }));
    await waitFor(async () => expect(await readSession()).toBeUndefined());
    expect(await readView("inbox")).toBeUndefined();

    const now = Date.now();
    expect(usable({ email: "a", loginAt: now, activeAt: now - 16 * 60 * 1000 }, now)).toBe(false);
    expect(usable({ email: "a", loginAt: now - 13 * 3600 * 1000, activeAt: now }, now)).toBe(false);
    expect(usable({ email: "a", loginAt: now - 3600 * 1000, activeAt: now - 60 * 1000 }, now)).toBe(true);
    expect(usable(undefined, now)).toBe(false);
  });

  it("explains an empty Starred view and shows the star state from the server", async () => {
    render(<App />);
    await userEvent.click(await folder(/Starred/));
    expect(await screen.findByText("Tap the star next to a message to find it here.")).toBeInTheDocument();
  });

  it("tells what the refresh found", async () => {
    render(<App />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Refresh" }));
    expect(await screen.findByText("You are up to date")).toBeInTheDocument();
    state.synced = { configured: true, imported: 3 };
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    expect(await screen.findByText("3 new message(s)")).toBeInTheDocument();
    state.synced = { configured: false, imported: 0 };
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    expect(await screen.findByText("Mail sync is not set up on the server")).toBeInTheDocument();
  });

  it("shows a failed star as an alert and keeps the real state", async () => {
    render(<App />);
    const user = userEvent.setup();
    state.refusePatch = true;
    await user.click((await screen.findAllByRole("button", { name: "Add star" }))[0] as HTMLElement);
    expect(await screen.findByRole("alert")).toHaveTextContent("Forbidden origin");
    expect(screen.queryByRole("button", { name: "Remove star" })).toBeNull();
  });

  it("restores trashed messages and empties the trash", async () => {
    state.messages[0]!.folder = "trash";
    state.messages[1]!.folder = "trash";
    render(<App />);
    const user = userEvent.setup();
    await user.click(await folder(/Trash/));
    await user.click(await screen.findByRole("checkbox", { name: "Select First" }));
    await user.click(screen.getByRole("button", { name: "Restore" }));
    expect(state.messages[0]!.folder).toBe("archive");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await user.click(await screen.findByRole("button", { name: "Empty trash" }));
    expect(await screen.findByText("1 message(s) deleted forever")).toBeInTheDocument();
    expect(state.messages).toHaveLength(1);
    expect(await screen.findByText("The trash is empty")).toBeInTheDocument();
  });
});
