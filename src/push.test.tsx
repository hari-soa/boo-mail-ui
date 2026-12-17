import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NotificationToggle } from "./components/NotificationToggle";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("notifications", () => {
  it("explains how to enable them on an iPhone browser", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ publicKey: "key" })));
    const notice = vi.fn();
    render(<NotificationToggle onNotice={notice} />);
    await userEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(notice).toHaveBeenCalledWith(expect.stringContaining("Home Screen"));
  });
});
