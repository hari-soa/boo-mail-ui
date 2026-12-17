import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { replyTo, splitAddresses, toCompose } from "./format";
import type { Message } from "./types";

const message: Message = {
  id: "1",
  folder: "inbox",
  from: "Friend <friend@example.com>",
  to: ["owner@boomail.test"],
  cc: [],
  subject: "<img src=x onerror=alert(1)>",
  body: "Hello from the night",
  isRead: false,
  isStarred: false,
  labelIds: [],
  date: "2026-12-13T04:00:00.000Z",
};

const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

const mockApi = (authenticated: boolean) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = String(input);
    if (url === "/api/auth/session") {
      return respond({ authenticated, totpRequired: true, email: "owner@boomail.test", csrfToken: "token" });
    }
    if (url === "/api/auth/login") return respond({ error: "Invalid credentials" }, 401);
    if (url === "/api/messages/counts") return respond({ inbox: 1, drafts: 0, spam: 0 });
    if (url === "/api/labels") return respond([]);
    if (url === "/api/push") return respond({ publicKey: null });
    if (url.startsWith("/api/messages/")) return respond({ ...message, isRead: true });
    return respond({ items: [message], total: 1, page: 1, pageSize: 50 });
  });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("BooMail", () => {
  it("shows the login form with a verification code and reports errors", async () => {
    mockApi(false);
    render(<App />);
    await userEvent.type(await screen.findByLabelText("Email"), "owner@boomail.test");
    await userEvent.type(screen.getByLabelText("Password"), "wrong");
    await userEvent.type(screen.getByLabelText("Verification code"), "123456");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid credentials");
  });

  it("renders hostile content as text and marks an opened message as read", async () => {
    const fetchSpy = mockApi(true);
    const { container } = render(<App />);
    await userEvent.click(await screen.findByText("Friend"));
    expect(screen.getByRole("heading", { name: message.subject })).toBeInTheDocument();
    expect(container.querySelector('img[src="x"]')).toBeNull();
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/messages/1",
      expect.objectContaining({ method: "PATCH", headers: expect.objectContaining({ "X-CSRF-Token": "token" }) }),
    );
  });

  it("builds addresses, drafts and replies", () => {
    expect(splitAddresses("a@b.co, c@d.co; e@f.co")).toEqual(["a@b.co", "c@d.co", "e@f.co"]);
    expect(toCompose({ to: "a@b.co", cc: "", subject: "s", body: "b" }, true).draft).toBe(true);
    expect(replyTo(message).to).toBe("friend@example.com");
  });
});
