import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/index.css", "utf8");

describe("motion", () => {
  it("defines every animation used by the theme", () => {
    ["float", "rise", "pop", "sheet", "fade", "flyby"].forEach((name) => {
      expect(css).toContain(`--animate-${name}:`);
      expect(css).toContain(`@keyframes ${name}`);
    });
  });

  it("stops the animations for people who ask for less motion", () => {
    const rule = css.slice(css.indexOf("prefers-reduced-motion"));
    expect(rule).toContain("animation-duration: 0.01ms !important");
    expect(rule).toContain(".ghost-flyby");
  });
});
