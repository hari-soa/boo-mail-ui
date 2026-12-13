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

## Production

`npm run build` writes the site to `dist/`. Set `UI_DIST` in the API to that folder so both are served from the same origin.

## Features

- Inbox, starred, sent, drafts, archive, spam, trash and all mail
- Labels in dark colors, search, reply and forward
- Sign out after 15 minutes without activity
