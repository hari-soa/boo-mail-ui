
import { routes, type VercelConfig } from "@vercel/config/v1";

const apiUrl = process.env.API_URL?.trim().replace(/\/+$/, "");

if (apiUrl && !apiUrl.startsWith("https://")) {
  throw new Error("API_URL must use HTTPS");
}

const headers = {
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(), payment=()",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

export const config: VercelConfig = {
  framework: "vite",
  buildCommand: "npm run build",
  outputDirectory: "dist",

  rewrites: apiUrl
    ? [routes.rewrite("/api/:path*", `${apiUrl}/api/:path*`)]
    : [],

  headers: [
    routes.header(
      "/(.*)",
      Object.entries(headers).map(([key, value]) => ({
        key,
        value,
      })),
    ),
  ],
};
