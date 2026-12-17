import type { VercelConfig } from "@vercel/config/v1";

const apiUrl = process.env.API_URL?.replace(/\/+$/, "");
if (!apiUrl?.startsWith("https://")) throw new Error("Set API_URL to the https address of the BooMail API");

const headers = {
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

export const config: VercelConfig = {
  framework: "vite",
  rewrites: [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }],
  headers: [{ source: "/(.*)", headers: Object.entries(headers).map(([key, value]) => ({ key, value })) }],
};
