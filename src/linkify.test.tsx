import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { linkify } from "./linkify";

const show = (text: string) => render(<p>{linkify(text)}</p>);

describe("linkify", () => {
  it("turns web addresses into safe links and keeps the punctuation outside", () => {
    show("Confirm at https://dashboard.render.com/email-reset/confirm?token=abc.def, please.");
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "https://dashboard.render.com/email-reset/confirm?token=abc.def");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
    expect(link.parentElement).toHaveTextContent(/…,$/);
    expect(link.parentElement?.parentElement).toHaveTextContent(/, please\.$/);
  });

  it("shortens a long address on screen but keeps the whole one in the link", () => {
    const long = `https://example.com/${"a".repeat(120)}`;
    show(long);
    expect(screen.getByRole("link")).toHaveAttribute("href", long);
    expect(screen.getByRole("link").textContent).toHaveLength(58);
  });

  it("links www addresses and email addresses", () => {
    show("See www.neon.tech or write to support@render.com");
    expect(screen.getByRole("link", { name: "www.neon.tech" })).toHaveAttribute("href", "https://www.neon.tech");
    expect(screen.getByRole("link", { name: "support@render.com" })).toHaveAttribute("href", "mailto:support@render.com");
  });

  it("never links script-like addresses and leaves plain text alone", () => {
    show("javascript:alert(1) and plain text");
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText(/javascript:alert\(1\) and plain text/)).toBeInTheDocument();
  });
});
