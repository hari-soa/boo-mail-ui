import { createHash, timingSafeEqual } from "node:crypto";
import nodemailer from "nodemailer";

interface Mail {
  to: string[];
  cc: string[];
  subject: string;
  body: string;
}

const digest = (value: string) => createHash("sha256").update(value).digest();

const addresses = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.length <= 20 &&
  value.every((entry) => typeof entry === "string" && entry.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+$/.test(entry));

const isMail = (value: unknown): value is Mail => {
  const mail = value as Partial<Mail> | null;
  return (
    !!mail &&
    addresses(mail.to) &&
    mail.to.length > 0 &&
    addresses(mail.cc) &&
    typeof mail.subject === "string" &&
    mail.subject.length <= 300 &&
    typeof mail.body === "string" &&
    mail.body.length <= 100000
  );
};

export async function POST(request: Request): Promise<Response> {
  const { MAIL_RELAY_SECRET, SMTP_HOST, SMTP_PORT = "465", SMTP_USER, SMTP_PASSWORD } = process.env;
  if (!MAIL_RELAY_SECRET || MAIL_RELAY_SECRET.length < 32 || !SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD) {
    return new Response(null, { status: 503 });
  }
  const given = request.headers.get("authorization") ?? "";
  if (!timingSafeEqual(digest(given), digest(`Bearer ${MAIL_RELAY_SECRET}`))) {
    return new Response(null, { status: 401 });
  }
  const mail: unknown = await request.json().catch(() => null);
  if (!isMail(mail)) return new Response(null, { status: 400 });

  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: Number(SMTP_PORT) === 465,
    requireTLS: true,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  try {
    await transport.sendMail({ from: SMTP_USER, to: mail.to, cc: mail.cc, subject: mail.subject, text: mail.body });
  } catch (error) {
    console.error("SMTP error:", error instanceof Error ? error.message : error);
    return Response.json({ code: (error as { code?: unknown }).code }, { status: 502 });
  }
  return new Response(null, { status: 204 });
}
