// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "../api/relay";

const secret = "s".repeat(32);
const send = (authorization: string, body: unknown) =>
  POST(new Request("https://ui.example/api/relay", { method: "POST", headers: { authorization }, body: JSON.stringify(body) }));

const configure = () => {
  vi.stubEnv("MAIL_RELAY_SECRET", secret);
  vi.stubEnv("SMTP_HOST", "smtp.example.com");
  vi.stubEnv("SMTP_USER", "me@example.com");
  vi.stubEnv("SMTP_PASSWORD", "password");
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("mail relay", () => {
  it("stays closed until it is configured", async () => {
    expect((await send(`Bearer ${secret}`, {})).status).toBe(503);
  });

  it("requires the secret and a valid message", async () => {
    configure();
    expect((await send("Bearer wrong", {})).status).toBe(401);
    expect((await send(`Bearer ${secret}`, { to: ["nope"], cc: [], subject: "s", body: "b" })).status).toBe(400);
  });
});
