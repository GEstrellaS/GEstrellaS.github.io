# Personal portfolio site — design

**Date:** 2026-08-20 · **Status:** approved by user (build, do not publish)

## Goal
A single static page that shows Gonzalo Estrella's projects with real screenshots, ready to
host on GitHub Pages (`GEstrellaS.github.io`) whenever the user chooses. No deploy/push
without an explicit ask.

## Scope
- Repo: `~/projects/personal-site/` — `index.html`, `styles.css`, `screenshots/`,
  `tools/capture.mjs` (Playwright re-capture script), this spec.
- No build step, no runtime dependencies. Only inline JS: light/dark toggle and a
  click-to-enlarge lightbox for screenshots.
- Theme-aware (prefers-color-scheme + manual toggle), responsive (375px → 1440px).

## Content
Header: name, one-line bio, links (GitHub `GEstrellaS`, email).
Project cards (each: screenshot → lightbox, title, one-line pitch, stack chips, 2–3 bullets, repo link):
1. SmashPoint — FPTM tournament platform (Next.js 16 / FastAPI / Postgres)
2. SmashReplay — match-video CV point segmentation & replay (FastAPI + OpenCV, TS frontend)
3. Inbox Triage — multi-account Gmail triage ranked by Claude (pnpm monorepo, Next.js, worker, Pub/Sub)
4. Claude Code ↔ Telegram Bridge — stdlib-only hooks bridge (Python)
5. Better Lingo — language-learning app (Next.js)
6. Yumi — food-gifting ecosystem: FastAPI backend + two Flutter apps
7. Prediction-market arb studies — Peru & Brazil Polymarket↔Kalshi research (Python; viewers).
   WNBA study is explicitly excluded.
Footer: contact links.

## Screenshots
Captured with Playwright at 1440×900 from the locally running apps
(3200 SmashPoint, 3000 Inbox Triage, 3100 Better Lingo, 8010/ui SmashReplay, 4000 Peru,
4100 Brazil viewer, 8000 Yumi API docs or a Flutter web build). Seeded/demo data only; any
real personal data (Inbox Triage) is blurred/redacted. Stored as optimized PNG/WebP under
`screenshots/`. Telegram Bridge has no web UI: a static mock of the bot conversation built
from the README's message format, labeled as an illustration.

## Verification
- HTML validated (no errors), page checked in light + dark and at 375/1440 widths via
  Playwright screenshots sent to the user.
- Repo committed locally; not pushed.
