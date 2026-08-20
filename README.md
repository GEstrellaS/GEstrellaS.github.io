# Personal site

Static portfolio page for Gonzalo Estrella: `index.html` + `styles.css` + `screenshots/`.
No build step, no runtime dependencies. Works as-is on GitHub Pages (serve the repo root).

## Preview locally

    python3 -m http.server 8765   # then open http://localhost:8765

## Edit

- Bio, links, contact: the `<!-- EDIT ME -->` comments in `index.html`.
- Each project is one `<article class="card">`; the first `.shot` in `.media` is the hero image,
  the `.thumbs` row holds extra screenshots. Any `.shot` opens the lightbox; arrows/←→ move
  within that card's gallery.

## Re-capture screenshots

`tools/capture.mjs` drives Playwright against the locally running apps (ports in the file).
It needs `playwright` resolvable from `tools/` — either `npm i -D playwright` inside `tools/`
or a symlink `tools/node_modules` to an existing install (gitignored).

    node tools/capture.mjs                 # everything
    node tools/capture.mjs peru-viewer     # one shot

Env vars for the logged-in / mocked shots (see comments in the script): `SP_ORG_EMAIL`,
`SP_ORG_PASSWORD`, `SP_ADMIN_EMAIL`, `SP_ADMIN_PASSWORD` (SmashPoint demo accounts),
`SR_TOKEN_FILE` + `SR_VIDEO` (SmashReplay guest-token JSON from `POST /auth/guest` and a
video id owned by that guest). Inbox Triage content is swapped for sample text before the
shot; the Telegram bridge image is rendered from `tools/telegram-mock.html`.

## Deploy (when you decide to)

Push to a `GEstrellaS.github.io` repo (or enable Pages on this one, root of `main`).
