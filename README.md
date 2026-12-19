# BooMail UI

Dark, minimal web client for [BooMail](https://github.com/hari-soa/boo-mail), built with React, TypeScript and Tailwind CSS.

## Getting started

Start the API first, with `APP_ORIGIN=http://localhost:5173`, then:

```sh
npm ci
npm run dev
```

Open http://localhost:5173. Requests to `/api` are proxied to port 3000.

## Tests

| Command | Runs |
| --- | --- |
| `npm test` | Unit tests with Vitest and Testing Library |
| `npm run e2e` | Cypress tests against a stubbed API |

## Deploy on Vercel

Import this repository in Vercel and set these environment variables:

| Variable | Purpose |
| --- | --- |
| `API_URL` | Address of the API, for example `https://your-api.onrender.com` |
| `MAIL_RELAY_SECRET` | The same value as on the API |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Mailbox used to send. For Gmail: `smtp.gmail.com`, `465`, the address and an app password |

[vercel.ts](vercel.ts) forwards `/api` to the API, so the browser only talks to one origin, and sets the security headers. [api/relay.ts](api/relay.ts) sends mail for the API, only with the shared secret and only as `SMTP_USER`.

The Vercel Hobby plan is for personal, non-commercial use.

## Self-hosting

`npm run build` writes the site to `dist/`. Set `UI_DIST` in the API to that folder so both are served from the same origin.

## Install as an app

Serve BooMail over HTTPS (or open it on localhost), then use the browser itself:

- Chrome or Edge on desktop: the install icon in the address bar
- Chrome on Android: menu, then "Install app" or "Add to Home screen"
- Safari on iPhone or iPad: Share, then "Add to Home Screen"
- Safari on macOS: File, then "Add to Dock"

The app has no install button.

## Offline

The service worker ([public/sw.js](public/sw.js)) keeps the app itself, never the API, so BooMail opens without a connection.

The inbox and the drafts, as you last saw them online, are also kept in this browser (IndexedDB) so you can read them offline. Everything else (Starred, Sent, Archive, Spam, Trash, All mail, labels and search) shows an offline page, and sending, editing and syncing need a connection. Back online, BooMail refreshes by itself.

The offline copy is not encrypted on the device. It is only used while the last activity is under 15 minutes old and the sign-in under 12 hours old, and it is erased when you sign out, when the idle timeout signs you out, or when the server says the session is over.

## Notifications

Sign in on each device and allow notifications when the browser asks. On iPhone and iPad (iOS 16.4 or later), first add BooMail to the Home Screen and open it from that icon. Notifications keep arriving after you sign out, until you turn them off in the device or browser settings. The service worker also shows notifications.

## Features

- Inbox, starred, sent, drafts, archive, spam, trash and all mail
- Labels in dark colors: nested, renamed, recolored or hidden, with unread counts
- Selection of several messages to archive, delete, mark or label them
- Search, reply and forward
- Sign out after 15 minutes without activity
