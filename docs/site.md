---
type: Proposal
title: Glaze site at ui.celados.com
status: accepted # proposed | accepted | superseded
description: >
  A documentation site built with Glaze on Solid 2 replaces the public Storybook at
  ui.celados.com: its skeleton follows fluidfunctionalism.com, its content comes from the
  sources Glaze already keeps (examples, discovery groups, props JSDoc).
when: >
  Before adding a page, an example or a generator to `site/`, or changing how ui.celados.com
  is built and deployed.
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-08T12:00:00+08:00 }
reviewed:
  {
    by: codex/gpt-6.2-sol,
    at: 2026-12-08,
    verdict: accepted with the changes folded in below,
  }
---

# Why

Storybook is a workbench: every state of every component, for review and e2e. It is not a
place where someone learns what Glaze is, picks a component and copies its usage. Fluid
Functionalism's site (https://www.fluidfunctionalism.com, source in `mickadesign/fluid-functionalism`
`app/`) is that place for FF. Glaze builds its own on Glaze and Solid 2, and the site becomes
the library's first downstream consumer: it imports only `@celados/glaze/*`, server-renders
every component and hydrates it on every build.

Storybook stays: stories, `sb:shot`, the e2e. It stops being the front door and moves to
`ui.celados.com/storybook/`.

# Skeleton (taken from FF)

| Region      | FF                                                                                                | Glaze                                                                                                                                                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Left rail   | Showcase, Introduction, Changelog, System pages, Components                                       | Sink, Patterns (the patterns index) and Storybook (`/storybook/`, a new tab; `/Storybook` 301s to it) on top, Introduction, Changelog, Foundations, the component groups of `scripts/discovery-groups.json`, the pattern kinds |
| Page        | 680px column: title, description, sections of preview + code, API reference                       | Same                                                                                                                                                                                                                           |
| Right panel | Live settings as one sentence: theme, accent, heading font, radius, size, icons, hover, primitive | Glaze's theming contract in the same sentence: mode, brand, gray, shape, size, scaling (the Storybook toolbar globals)                                                                                                         |
| ⌘K          | Command menu over every page                                                                      | FF's CommandMenu ported (tabs, settings, actions) on UI SDK's Command parts and Glaze's style functions; a pattern page also matches "pattern" and its kind                                                                    |
| Home        | Bento of live components                                                                          | Same, from the examples                                                                                                                                                                                                        |
| Agents      | `llms.txt`, every page as `.md`                                                                   | Same, generated from the page data                                                                                                                                                                                             |

# Chrome: ported from FF, accepted against FF

The site chrome (the rail and its search, the right settings panel, the bar floating at the
bottom of a narrow screen and its menus, the page header with its prev/next arrows, the install
prompt, the home hero) is ported from FF's site
source (`mickadesign/fluid-functionalism` `app/` and `components/`, at the pin in
[site-pages](site-pages.md#context)): its markup structure and values, not a freehand
look-alike. A chrome change is accepted by the [design oracle](#design-oracle) for the regions
it covers (rail, panel, footer, mobile, page, command, home) and by side-by-side
screenshots against https://www.fluidfunctionalism.com at 1440, 1100 and 390, light and dark,
where it does not. Every remaining difference is declared in `site/oracle/deviations.ts` with
its reason (Glaze has no such setting, the repository is private, content is Glaze's own, a
library component as shipped). Breakpoints are FF's: under 1280px both rails give way to the
floating bar, the bento has two columns from 768px and three from 1280px.

The credit is FF's way: no page footer; the line under the right panel (and under the floating
bar's settings) reads "Design: Fluid Functionalism" and Celados, and the Credits page stays in
the rail.

The rail dots a page for 30 days from the day it went out (FF's New dot, in the accent). That day
is the release that first shipped the page's module (`added` per release in
`scripts/changelog.mjs`, from each release commit's `exports` and tree; `site/src/lib/new-pages.ts`),
so nothing is kept by hand and a page with no module gets no dot. The visitor's clock decides
after mount, never the render: pages are cached at the edge.

| Path                                                | Region                                                                                       |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `site/src/components/shell.tsx`                     | The grid: rail (256px, 8px in), page, right panel (content-tall, sticky), the credit line    |
| `site/src/components/rail-nav.tsx`                  | Rail groups (label, count, rule), items, New dots; the bar's page menu filters it by a query |
| `site/src/components/search.tsx`                    | ⌘K: one dialog at the shell's root (`SearchProvider`), the Search rows that open it, hints   |
| `site/src/components/settings-panel.tsx`            | "Make them yours" in the panel and in the bar's menu (heading, GitHub); the credit           |
| `site/src/components/settings-sentence.tsx`         | The settings as one sentence: each value a word's Select with its keycap, fluid hover, FLIP  |
| `site/src/lib/setting-rows.ts`                      | The words: name, shortcut key, values, swatch                                                |
| `site/src/components/settings-shortcuts.tsx`        | The single-key shortcuts, keycap press and toast                                             |
| `site/src/components/mobile-nav.tsx`                | Below 1280: the bar floating at the bottom, its page menu (search, rail) and settings menu   |
| `site/src/components/page-heading.tsx`              | Title row with prev/next arrows and ←/→                                                      |
| `site/src/styles/page-header.ts`                    | FF's page column and header values, shared by doc pages and the home hero                    |
| `site/src/lib/install-prompt.ts`, `copy-prompt.tsx` | The install prompt (opening with the sentence, word for word) and its copy button            |
| `site/src/components/doc-page.tsx` (`PageInstall`)  | A component or foundation page's Installation row (Copy prompt)                              |
| `site/src/components/installation.tsx`              | The Introduction's Installation                                                              |

# Stack

The app shape `verification/start/` holds for the packed-consumer check:
`@solidjs/vite-plugin` in start mode with `ssr: true`, `@solidjs/router` with
`filesystem-routing` file routes, `@solidjs/meta`, `@cloudflare/vite-plugin` so dev, build and
preview run in workerd, StyleX through its Vite plugin. `site/vite.config.ts` imports
that fixture's `tooling/` (`clientBuildOnce`) instead of a third copy.

Every page renders on the Worker: the visitor's theme comes from a cookie, so the first byte
is already in their theme. The rendered page is cached at the edge per format and settings
([edge cache](#edge-cache)). The Markdown twins and `llms.txt` carry no theme and are the
same for everyone.

`site/` sits in this repository with its own `vite.config.ts` and TypeScript program
(`harness.config.ts`); its dependencies are root `devDependencies` (never published, `files`
excludes `site/`). It reaches Glaze only through `@celados/glaze/*`: `lint-patterns-boundary`
holds `site/` to that and keeps `src/` from importing it. It may read `patterns/` (as an app
copies them in), `scripts/discovery-groups.json` and `verification/start/tooling/`. The
packed-tarball check (`verify:consumers`) still owns "what is published works".

| Path                                                                            | Role                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `site/src/content/pages.ts`                                                     | The page registry: slug, title, description (the module's line in `discovery-groups.json`), section, `load()` of the page body. The rail, `llms.txt` and the Markdown twins come from it                                                                                    |
| `site/src/content/<page>.ts`                                                    | A page body (`DocPageData`, default export): intro and sections of Markdown text + example                                                                                                                                                                                  |
| `site/src/examples/<component>/<name>.tsx`                                      | One example per file, imports only `@celados/glaze/*` and Solid, so its source (`?raw`) pastes into an app as is                                                                                                                                                            |
| `site/src/routes/docs/<slug>.tsx`                                               | The page route: `<DocPage>` over the registry entry and the body                                                                                                                                                                                                            |
| `site/src/middleware.ts`                                                        | `/llms.txt`, `/docs/<slug>.md` twins (also served at `/docs/<slug>` to `Accept: text/markdown`, as `ctx read` sends; each page links its twin as `rel=alternate`), redirects of the old Storybook URLs and of FF's URLs (`/docs/<ff-slug>`, `.md` too) to their counterpart |
| `site/src/content/coverage.ts`                                                  | What the site covers: FF pages mapped to a section (`ffMapped`) or declared absent with a reason (`ffAbsent`), component modules without a page (`helpers`); the redirects come from it                                                                                     |
| `site/gateway/src/settings.ts`, `site/src/lib/settings-context.tsx`, `theme.ts` | The right panel's settings: cookie ⇄ `Settings` ⇄ Glaze theme bundles on `<html>`; the cookie's contract is the gateway's, since the cache key follows it                                                                                                                   |
| `site/gateway/`                                                                 | The gateway Worker in front of the pages: cache key, format negotiation, the settings contract ([edge cache](#edge-cache))                                                                                                                                                  |

# Content: one source per fact

How a page is written, step by step, and the brief for agents writing batches of them:
[writing site pages](site-pages.md).

**FF's content is ours to reuse, credited.** Glaze is built on Fluid Functionalism's whole
design foundation and says so on the site: FF is MIT (`vendor/fluid-functionalism-LICENSE`,
which covers its documentation), so its prose, section structure, demo scenarios and design
notes (`skills/fluid-functionalism/references/craft.md`) are carried over, not rewritten. The
site never presents the design system, the motion, the color system or the charts as Glaze's
own invention: every page derived from FF says so and links its FF page, and a Credits page
lists every upstream with its license, generated from [provenance](provenance.md) (FF, bklit
charts, effect-ui, beUI, shadcn, ramka). What is never carried over: FF's name and identity as
the site's (logo, titles, OG images, author byline), and anything that describes FF's React
build instead of Glaze's: code samples, props tables, install steps and the shadcn comparison
are Glaze's own.

- **Examples.** One module per example, paste-able as is, rendered on the page and shown
  through `?raw`, so the code on the page is the code that runs. Storybook's `docs-*` stories
  move onto these modules as their pages are written; Storybook-only args, review frames and
  fixtures stay in `stories/`. Because an example is pasted as is, the Code tab carries a Copy
  code button at the right of the bar, which FF's frame does not have. Its highlighted code
  loads when the tab opens ([Code tab](#code-tab)).
- **Fonts.** The site loads the full Inter variable font (the `inter-ui` package,
  `site/src/styles/fonts.css`), as FF's site loads InterVariable.ttf: the key caps' ⌘ ↑ ↓ ↵
  are Inter's glyphs. A site asset, not the library's (Glaze ships no fonts); Storybook keeps
  `@fontsource-variable/inter`.
- **Pages.** The registry is the page list: a page exists when it is registered and has a
  route. `discovery-groups.json` supplies descriptions and groups, not the list (it also names
  style functions, motion and the chart kit, which are not all pages).
- **API reference.** First Glaze's own surface per component: the props it adds, the UI SDK
  props it removes or re-defaults (Switch drops `children`; Select's `placeholder` and
  `sideOffset` defaults differ), then one link per part to UI SDK's page for the rest. Try it
  by hand on Switch and Select, and generate it (tsrs or the TypeScript API) only if the
  batch pays for a new dependency.
- **Changelog.** Derived from git at build time, never kept by hand
  (`scripts/changelog.mjs`, through the `virtual:glaze-changelog` module of
  `site/vite/changelog.ts`, rendered on FF's changelog timeline by
  `site/src/components/changelog.tsx`; `content/changelog/` keeps the sections for the `.md`
  twin). Each release is FF's month block: the version as the title, its headline (or the
  kinds of change it carries) as the subtitle line, the date and commit, then one group per
  kind with its count. A release is a first-parent
  commit on `main` that raised `package.json`'s `version`: the commits a `v<version>` tag
  releases (`release.yml`). Its date is that commit's; its headline is what the release subject says after
  the version (`release: 1.2.0 — the gist`); its entries are the subjects of the commits since
  the previous release that touch the package's `files`, grouped Features (`feat`), Fixes
  (`fix`), Changes (`perf` and component-named subjects), with housekeeping types (`docs`,
  `chore`, `test`, `ci`, `refactor`…) and repo-machinery scopes (`release`, `ci`, `site`,
  `stories`, `oracle`…) left out. Git tags and GitHub Releases (v0.1.1, none since)
  are not sources: the version bump is. The build needs the full history, so `ci.yml`
  `check` and `site.yml` check out with `fetch-depth: 0`; a shallow clone fails the build
  instead of shipping a truncated changelog. `node scripts/changelog.mjs` prints it.
- **Sink.** `/sink` (`site/src/routes/sink.tsx`) is a bento of working surfaces ported from
  the [UI SDK sink](https://ui-sdk.dev/sink) (Apache-2.0, credited on Credits). One folder per
  upstream group, `site/src/sink/<group>/index.ts` exporting a `TileGroup`, collected by
  `site/src/sink/tiles.ts`; `tile.tsx` is the shared frame. A tile keeps the upstream id,
  title and blurb. Its `definePrimitive` is copied unchanged into its own module
  (`motion/day-plan.ts`) and rendered with `createParts` from `@ui-sdk/solid/primitive`; the React shell is rewritten in
  Solid; `@ui-sdk/react/<x>` components become Glaze components; the look is StyleX on Glaze
  tokens, no tile stylesheets. A tile keeps its upstream `tone`, and each tone is a Glaze region (`site/src/sink/tone.ts`,
  [color regions](color-regions.md)): `white` and `paper` stand on the page and follow the
  visitor's settings, the colored tones are a brand's tint or solid ground, `ink` and
  `blueprint` are pinned dark, so Glaze components inside take the tile's colors. Popups a tile opens render in place (UI SDK) and take the tile's theme. `site-check`
  loads `/sink`; `bun run site:sink-check <url> --sheets <dir>` checks every tile in light and
  dark and writes contact sheets.

# Deploy

Two Workers ([edge cache](#edge-cache)): `glaze-explorer` on the `ui.celados.com` custom
domain (`site/wrangler.jsonc`), which runs Solid's handler, and the gateway
`glaze-site-gateway` (`site/gateway/wrangler.jsonc`) on the page routes. The deploy token may
edit only these two scripts. The client build is the site Worker's static assets, with the Storybook build copied under `/storybook/`
(`bun run site:assemble`). Old Storybook URLs (`/?path=…`, `/iframe.html?…`, `/index.json`)
answer 301 to their `/storybook/` twin, query kept.

```sh
bun run site:dev                 # workerd dev server, 127.0.0.1:6020
bun run site:build               # site/dist/{client,server}
bun run storybook:build && bun run site:assemble   # Storybook under /storybook/
bun run site:preview             # the built Worker in workerd
```

**Known, not a bug: a tab open across a deploy.** Each deploy replaces the hashed client
chunks, so a tab loaded before it fails on its next client navigation: the console shows 404s
for `assets/<page>-<hash>.js` and `TypeError: Failed to fetch dynamically imported module`, and
the page shows "Uncaught Client Exception". A reload fixes it. Seen 2026-12-08, a day of many
deploys. Left unfixed on purpose (rare on a docs site, no data at stake). If it ever matters,
turn a rejected page chunk into a document load of the same URL.

# Edge cache

A miss renders the page on the Worker (Pages p50 47–52 ms CPU, p90 101–125 ms, every page
once from Hong Kong, 2026-12-09); a hit is served from Cloudflare's cache and never renders.
The page is the same for every visitor who shares its format and settings, so it is cached
under exactly those ([Workers Caching](https://developers.cloudflare.com/workers/cache/)).
Two Workers do it:

- **The site Worker**, `glaze-explorer` (`site/wrangler.jsonc`, `site/src/worker.ts`), on the
  `ui.celados.com` custom domain: the static assets, which answer before any code runs, and
  the `Pages` entrypoint, the only cached one (`cache.enabled`), which runs Solid's handler.
  Its default export renders directly, uncached, for what reaches it outside the gateway's
  routes: the old Storybook URLs (301s), the 404, and `/` or `/llms.txt` with a query string.
- **The gateway**, `glaze-site-gateway` (`site/gateway/`), on the routes `ui.celados.com/`,
  `/docs*`, `/sink*` and `/llms.txt` (a route takes precedence over the custom domain). It
  computes the key and calls `Pages` over a service binding with `cf.cacheKey`; the callee's
  cache answers a hit without running the site Worker. A method other than GET and HEAD goes
  to the site's default export.

Why two: a hit's latency follows the size of the script whose cached entrypoint is called,
not what that script runs. With the gateway inside the site Worker, more than half the HTML
hits from outside took 0.5–1.5 s to the first byte (Globalping, six locations, 2026-12-09:
`/docs/button` p50 about 600 ms, 15–17 of 24 over 500 ms), though the gateway ran 3–25 ms and
loaded Solid's handler only on a miss (startup 8 KB of a 17 MB script). The same
two-entrypoint Worker answered hits in p50 47–68 ms from a 30 KB script and in p50 630 ms
when it also carried the site's 17 MB of modules, never imported; a 2 KB gateway Worker in
front of the full site answered them in p50 67 ms (1 of 24 over 500).

Measured after the split (2026-12-09, Globalping's six locations, passes 2–5, hits only):
`/docs/button` p50 47 ms, p90 93; `/docs/button.md` p50 40, p90 85; `/docs/button` with a
dark-theme cookie p50 45, p90 76; none of the 69 over 500 ms, against p50 508–600 and 6–17 of
23–24 over 500 before. From Hong Kong a page answers like a static asset (p50 98–110 ms to the
first byte after the request, the asset 105).

- **Routes, checked against the build.** No static asset lives under the routed paths (the
  client build is `assets/`, `favicon.svg` and `storybook/`), so the gateway never shadows a
  file. `/docs*` takes the `.md` twins and any query string. A route pattern matches the
  query string too, so `/?…` and `/llms.txt?…` miss the exact patterns and reach the site
  Worker, uncached: the old `/?path=…` Storybook links (a 301, never cached anyway) and a
  campaign link to the home page.
- **The gateway stays small.** It imports only `site/gateway/`; the request contract it keys
  on lives there (`negotiate.ts`, `settings.ts`) and the site imports it from there, never
  the reverse. It marks what it answers with `x-glaze-gateway: 1`, and `site-check` against
  production asserts the routed paths carry it and `/?…` does not. `bun
  scripts/site-gateway.ts check` fails when the bundle passes 20 KB or takes
  a module from outside `site/gateway/`; CI runs it. A gateway that needs site code is a
  design error, not a reason to raise the limit.
- **Key** (`site/gateway/src/key.ts`): `{siteVersion}/{origin}/{format}/{settings}{path}{search}`.
  `siteVersion` is `glaze-explorer`'s deployed version ID (`SITE_VERSION` env var on the gateway);
  the origin is there because `llms.txt` and the redirects write it into the body and `http://` is
  not redirected (the cache belongs to the Worker, not to a host). `format` is the negotiated
  one (`html` or `markdown`, `negotiate.ts`), never the raw `Accept`; `settings` is the cookie
  normalized by `settingsKey` (every field in a fixed order, defaults filled in; a malformed
  cookie counts as none), `-` for Markdown, which has no theme. The request `Pages` renders
  carries only what the key names (`accept: text/html` with the canonical cookie, or
  `accept: text/markdown`, plus `x-glaze-expect-version: {siteVersion}`): no other header reaches
  the render.
- **Invalidation: explicit site version + callee guard**.
  Workers Caching includes the callee Worker's version in its cache key, so in steady state each
  site deploy starts an empty cache. During deployment propagation, however, the ~17 MB site
  Worker takes up to ~110 s to converge across POP servers and upper-tier POPs (observed on
  2026-12-10 in `HKG -> HKG`, `HKG -> TPE`, and `NRT -> ICN`, poisoning `/sink` and `/docs/button`
  in `HKG` for the full TTL while `NRT` stayed healthy): the cache layer can advance its key to
  `V_new`, miss, dispatch to a lagging `V_old` isolate, and store `V_old`'s `200` HTML (pointing at
  assets `V_new` 404s) under `V_new`'s cache slot for `max-age=86400, stale-while-revalidate=604800`.
  Two pieces together make cross-version cache poisoning unreachable:
  1. **Callee header guard (`site/src/worker.ts`, `site/src/cache-guard.ts`).** `glaze-explorer`
     binds `version_metadata` (`CF_VERSION_METADATA`). `Pages` answers `EDGE_CACHE_CONTROL`
     (`public, max-age=86400, stale-while-revalidate=604800`) only when `status === 200` and
     `x-glaze-expect-version` equals `CF_VERSION_METADATA.id`; any mismatch, missing header (any
     direct or unconfigured caller), or missing metadata fails closed to `no-store`.
  2. **Version prefix on `cf.cacheKey` (`site/gateway/src/key.ts`).** The header check alone is not
     enough: in the quadrant where the cache layer has already switched to callee `V_new` while an
     old gateway (`V_old`) hits a lagging `V_old` isolate, `expected === actual` (`V_old === V_old`)
     passes, so `Pages` allows caching into `(V_new, "V_old/…")`. The `V_old/` prefix keeps that
     slot isolated from the new gateway (`V_new/…`), and deploying the new gateway _before_
     promoting `V_new` (below) ensures `G_old` is already gone before `(V_new, "V_old/…")` can ever
     be written or read. If `SITE_VERSION` is unset on the gateway, the gateway also fails closed
     with `cache: 'no-store'` and omits the header.
     The gateway hands the browser `no-cache` (HTML: `private, no-cache` with `Vary: Accept, Cookie`),
     so a tab never holds a page across a deploy and no shared cache downstream keeps a theme.
- **Deploy order: upload site → deploy gateway → promote site** (`scripts/site-deploy.ts`,
  `bun run deploy:site`, `site.yml`). Promoting the site _before_ replacing the gateway leaves a
  failure gap: if the gateway deploy fails (or someone deploys the site by hand without the
  gateway), `G_old` keeps reading `(V_new, "V_old/…")`, which a lagging `V_old` isolate can fill
  with `V_old` HTML while `V_new` serves assets. `bun scripts/site-deploy.ts` closes that gap in
  three steps:
  1. `wrangler versions upload --config site/dist/server/wrangler.json` uploads `V_new` at 0%
     traffic (its static assets stay isolated to `V_new`'s asset manifest until promoted) and reads
     `version_id` from `WRANGLER_OUTPUT_FILE_PATH` (no post-deploy `deployments status` race).
  2. `bun scripts/site-gateway.ts deploy --site-version <version_id>` hashes the gateway's bundle
     modules, `wrangler.jsonc`, and `SITE_VERSION` into the gateway tag, skips only when all match,
     and otherwise deploys the ~5 KB gateway with `--var SITE_VERSION:<id>`. While `glaze-explorer`
     still runs `V_old` for the next few seconds, `expected !== actual`, so `Pages` answers
     `no-store` with zero cache writes.
  3. `wrangler versions deploy <version_id>@100% --yes` promotes `V_new` to 100% traffic.
     Every partial failure stays consistent: if step 1 or 2 fails, `V_new` was never promoted and
     `G_old` keeps serving `V_old`; if step 3 fails after step 2 succeeded, the gateway expects an
     undeployed version so `Pages` fails closed to `no-store` (uncached, no poisoning) until you rerun
     `bun scripts/site-deploy.ts` (to finish shipping) or `bun scripts/site-gateway.ts deploy` (to
     re-pin the gateway to the still-live `V_old`). **Rolling back `glaze-explorer` alone** likewise
     fails closed (uncached `no-store`, never poisoned) until you re-pin the gateway with the one-line
     recovery command `bun scripts/site-gateway.ts deploy`. `versions upload` + `versions deploy`
     carries code, static assets, `version_metadata`, and `exports.Pages` cache config while leaving
     the attached `ui.celados.com` custom domain untouched; if `routes` in `site/wrangler.jsonc` ever
     change, apply them with `wrangler triggers deploy --config site/dist/server/wrangler.json`.
     `site.yml` refuses to deploy if `GITHUB_SHA` is not the current `origin/main` HEAD, preventing a
     stale `gh run rerun` from rolling the site back. A change to the contract (a new setting, a new
     format) still works safely because the site is uploaded first and `Pages` fails closed on version
     mismatch during the brief step 2 → step 3 window.
- **Never cached:** anything but a 200 (`no-store`: redirects, the 404, errors), any method
  but GET and HEAD. A response whose content depends on something outside the key is a bug
  of the page: a demo never reads the clock (the calendars and date pickers take a fixed
  `today`, `2026-10-16`), the visitor or a random seed while rendering; what changes per
  visit is computed after mount.
- **Warm-up:** `site.yml`'s `site-check` after the deploy requests every page once, so most
  pages are hits from then on. The lower tier is per Cloudflare location: a location's first
  visitor after a deploy fills it from the upper tier.

`bun scripts/site-cpu.ts --hits` reads the hit rate.

# Code tab

An example's highlighted code is not in the page. `site/vite/example-code.ts` highlights each
`?code` import at build time (Pierre) and emits the HTML as a static fragment,
`assets/code/<hash>.html`, served at `/assets/code/<hash>` (Workers static assets answer
`.html` with a 307 to the bare path, so the URL has no extension); dev serves the same
fragments from memory. The module keeps only `{ source, href }`: `source` for Copy and the
Markdown twins, which carry the full code, and `href` for the panel, which fetches it the
first time the Code tab opens (`site/src/lib/code.ts`). Pattern source rows load the same
way. A server render leaves the closed panel empty, so find-in-page does not see code no one
opened; that is accepted. A playground's code is written live from its controls and stays
inline (`{ source, html }`).

Measured 2026-12-09: client JS 32.9 → 10.1 MB, the Worker 41.5 → 17.2 MB (gzip 5.6 → 4.2
MB), sidebar's HTML 994 → 598 KB and its page chunk 510 → 126 KB, Command's 410 → 78 KB.
Over the wire (brotli) the gain is small, since highlighted HTML compresses well: sidebar's JS
662 → 636 KB and document 74 → 45 KB. What it buys is parse and render work: a production
miss renders in p50 42 ms CPU instead of 61 (p90 168 instead of 212).

# Client chunk grouping

The client build in `site/vite.config.ts` lets Rolldown inline shared chunks up to
10 KiB. The Worker keeps its own chunk graph. In the [#7](https://github.com/celados/glaze/issues/7)
trial, cold visits to Button, Switch, Sidebar and Area Chart went from 138–189 JS
requests to 62–78. Brotli JS bytes grew by 8–10% on those pages and 14% on the
home page. The 4 KiB limit saved fewer requests and was slower on all five pages.

The comparison alternated production builds in fresh Chromium contexts on local
workerd. Median time to `html[data-hydrated]` fell 34–53% over five local runs per
page and 29–42% over three runs on Button, Sidebar and Home at 40 ms RTT and
10 Mbps. Local HTTP/1.1 emphasizes request count. Recheck on the deployed protocol
before extrapolating those timings to visitors.

Keep the registry eager. The rail uses all page metadata on every page, so
`import defer` added wrappers without skipping any of that work.

# Follow-ups

Recorded, not scheduled:

- **`@pierre/words` and the Markdown highlighter at build time.** Prose Markdown is still
  highlighted in the client (`html-*.js`, 170 KB on every docs page); moving it to the build
  like examples would drop it.
- **Solid's `link` header.** Recheck preload header size when changing client chunk grouping.
- **Query strings.** Under `/docs` and `/sink`, `?utm_*` and other unknown parameters each
  render and cache their own copy; `/?…` misses the gateway's routes and renders uncached on
  the site Worker. If the hit rate shows it, the gateway can drop unknown parameters, and take
  `/*` once the old Storybook redirects (`/?path=…`) and the assets are answered in front of it.

# Checks

`bun scripts/site-check.ts <url> [--dev] [--storybook]`: every page `llms.txt` lists answers
200 and hydrates, its Markdown twin answers, an unknown path answers 404, the old Storybook
URLs redirect, a switch toggles after hydration, a theme choice survives a reload. Any page
or console error fails it; with `--dev` (against `site:dev`) so does any Solid diagnostic
outside `tests/diagnostics/allowlist.ts`. Diagnostics are a dev-build signal; the production
build is checked for behavior. A resource another host refuses (a flag from flagcdn.com) only
warns.

**Coverage** (`site/src/content/coverage.ts`). The same run holds the site to two inventories:

- **FF's pages**, from FF's live `llms.txt`: each slug lands on exactly one counterpart, printed
  as a table. _paired_: our page of that slug, or one whose `meta.ff` names it (a page of the
  exact slug wins over other claims; several claims and no exact page need an `ffMapped`
  entry). _mapped_: `ffMapped`, a page and section title; the anchor is the title's
  `sectionId` (`site/src/lib/section-id.ts`), the id DocPage puts on every section. _absent_:
  `ffAbsent`, with the reason. A slug with none of these fails, and so does a stale
  declaration (FF dropped the slug, or a page now covers it) or a `meta.ff` FF no longer lists.
  When FF cannot be fetched (offline, Vercel's firewall 403) this part warns and is skipped:
  a third-party outage never fails CI.
- **Glaze's component modules** (package.json's `./*`, `src/components/*.tsx`): each is some
  page's `meta.module` or has a `helpers` line saying where it is documented instead; a stale
  line fails.

Every FF slug paired under another slug or mapped answers `/docs/<ff-slug>` with a 301 to our
page and anchor, and `/docs/<ff-slug>.md` with a 301 to our twin (middleware; a slug that is
one of our pages is never redirected). The check follows each: the target answers 200 and its
HTML carries the anchor's id.

CI's `check` job runs it on every change against the built Worker (`site:preview`): the site
server-renders and hydrates every component the way an app does, so it is also the library's
start-mode SSR gate. `site.yml` runs it again against ui.celados.com after each deploy.

**Performance.** Measure the brotli size and the per-page CPU before the raw HTML size: raw
bytes overstate what repeats (classes, hydration keys) and say nothing about render time.

- Production CPU and wall per page, from Workers Observability:
  `bun scripts/site-cpu.ts [--hours N | --since <iso> [--until <iso>]] [--pages | --gateway | --hits] [--total]`;
  `--pages` is renders only (misses), `--gateway` the gateway Worker (every routed page
  request, hit or miss), `--hits` the edge hit rate per path (1 − renders / gateway
  requests).
- Where a cold Worker spends its startup and first requests, locally:
  `@rolldown/perf-kit` (it needs a patch for Vite+; Glaze does not install it): `worker-config --app site` writes `site/perf-kit.vite.config.ts` (do not commit it), then
  `bunx vp build --config perf-kit.vite.config.ts` in `site/` and
  `node <perf-kit>/harness.mjs worker-scan --app . --dist dist --worker server --request /docs/<slug> …`.
  Run the harness with node: under bun it loses its inspector socket.

# Design oracle

The site is a port of FF's site, so its look is held to that site element by element. The
owner's rule (2026-12-08): every design port on the site delivers pixel-level oracle evidence
against the reference. Site chrome (rail, right panel, ⌘K, the floating bar and its menus), doc-page frames
(header, example frame, code, API table) and demos are accepted by this oracle's report and
nothing else: green `site-check`, typecheck and screenshots "looking right" are not acceptance.
This applies to `site/` only. For the component library, FF stays a design baseline and not a
verification target (no pixel diff in Storybook, [fluid-sync](fluid-sync.md)).

```sh
bun run site:dev -- --port 6054 --strictPort &          # or any served build
bun scripts/site-oracle.ts http://127.0.0.1:6054 [--pages switch,drawer] [--viewports 1440] [--themes dark] [--shape sharp] [--size compact]
bun scripts/site-oracle.ts --calibrate                  # FF against itself, then with planted defects
```

| File                               | Role                                                                                                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `site/oracle/pairs.ts`             | The map: each pair is one element on both sites (Playwright selectors, measured inside a parent pair) and the scenarios (pages and UI states, viewports) that measure it |
| `site/oracle/deviations.ts`        | Decided differences, each with the reason it rests on. An undeclared difference fails                                                                                    |
| `scripts/site-oracle.ts`           | The run: capture, compare, report; exit 0 pass, 1 an undeclared difference, 2 the oracle itself is broken                                                                |
| `scripts/site-oracle/capture.ts`   | Loads one site frozen and measures every pair                                                                                                                            |
| `scripts/site-oracle/compare.ts`   | Checks and tolerances                                                                                                                                                    |
| `scripts/site-oracle/reference.ts` | FF's side: throttled, cached                                                                                                                                             |

**What is compared.** Every scenario (home, Introduction, Switch, Motion, Select, Changelog,
plus states: Switch's Code tab, Select open, the right panel's select open, the floating bar's
page menu and settings menu open, ⌘K open) at 1440, 1100 and 390px (states at the widths where they exist), light and
dark (FF's `ff_theme` cookie, Glaze's `glaze-site=mode%3D…`), with the radius and size set
the same on both (the owner's call, 2026-12-08: compare like with like; FF's `ff_shape` /
`ff_size` cookies, the `shape` / `size` of Glaze's): `--shape rounded --size default` by
default, Glaze's own default and the main pass; `--shape sharp` (FF's default) or `--size
compact` run the other passes. The accent stays each site's (Glaze's brand against FF's Blue,
a declared difference). Both sites load with reduced
motion, transitions off and running animations finished, fonts loaded, Glaze hydrated
(`html[data-hydrated]`), the pointer parked in a corner. Per pair:

- **presence**: rendered on both or on neither (both rails give way to the floating bar under 1280px, as FF's). Absent on Glaze is `missing`, absent on FF `extra`.
- **geometry**: x, y, width, height relative to its parent pair's box (regions relative to the
  viewport), within 1px.
- **style**, exactly after normalization: font family (first family, `Variable` dropped), size,
  weight (a `wght` variation counts as the weight), line height, letter spacing and color,
  read from the element that paints the first visible text; background, border, radius,
  padding, gap, shadow and opacity of the element itself (containers compare these only).
  Colors are composited the way they paint (a background over its ancestors', text over the
  background behind it) to 8-bit sRGB on a canvas, so `border-border/60` over white and a
  pre-mixed gray compare equal; ±2/255 per channel absorbs notation conversion. Shadow layers
  that paint nothing (Tailwind's empty `transparent 0 0 0 0` ring slots) are dropped.
- **text**, for labels both sites share by design (rail items, tabs, keycaps).
- **pixels**: the two element crops through pixelmatch (anti-aliasing ignored), at most 0.1%
  differing, when both carry the same text (`always` for shells like the drawer). Where text
  legitimately differs, geometry and style are the evidence. Under 1280px the floating bar
  is fixed over the page: its own pairs are cropped first, then it is hidden (on both sites,
  found by its `mobile.*` selectors) for every other crop, so a crop shows its element and
  not the part of the bar that happens to float over it.

**Reading the report.** `.scratch/site-oracle/report.html` (open from disk) has the baseline
by region, check kind, scenario and viewport, then each scenario × viewport × theme: both
screens side by side, an onion-skin slider, the whole-screen diff heatmap (informative: text
differs), the failing checks with both values, and the failing crops with their heatmaps.
`report.json` holds the same without the passes.

**Changing the map.** A chrome rewrite that moves an element updates its Glaze selector in
`pairs.ts` (semantic selectors: roles, labels, hrefs, landmarks; `:visible` on popups and
dialogs, since Glaze keeps closed ones mounted); it never loosens a check or
drops a pair to go green. A deviation names the decision it rests on (this doc, the owner's
call); "Glaze's code samples are its own" is one, "close enough" is not. A full run lists
deviations that matched nothing as stale.

**The reference is a third-party site.** Vercel's firewall denies an address that loads
fluidfunctionalism.com in bursts (HTTP 403, `x-vercel-mitigated: deny`, for minutes). So FF is
captured once per scenario × viewport × theme into `.scratch/site-oracle-ff/` and reused for 7
days (`--ff-max-age`, `--refresh-ff`); a change to a pair's FF side or to the capture code
retakes it. Loads go through one persistent profile (FF's assets come from its HTTP cache),
15s apart (`--ff-interval`), without FF's analytics, and wait out a refusal (2 minutes, 4
times). A cold full run (48 runs) takes about 10 minutes; a warm one about 3. Not in CI for the same
reason: it is a manual gate, run before a site design change is called done.

**Calibration.** `--calibrate` runs Switch at 1440px against FF itself (live against the
cached reference: must be 0 failures, the measured pixel noise floor is printed) and against
FF with five planted defects (letter spacing, a border color, a 2px shift, padding, an outline
in a demo); each must be caught. Run it after changing `capture.ts` or `compare.ts`. An FF
selector that matches nothing in a full run breaks the oracle (exit 2): FF changed, update the
map before reading results.

**Blind spots.** Hover, focus and press states are not measured (the pointer is parked);
motion is frozen, so timing and springs are not compared (that is the components' business);
only the first element a selector matches is compared, so a list is held by one
representative row, not row count or order; nested scroll containers and their scrollbars
are judged by the box only; the page column's content below the pairs (long prose, every
example after the first) is covered by the whole-screen heatmap alone, which is not a
verdict; pages and states not in `pairs.ts` are not seen at all.

# Phases

1. **Shell (done 2026-12-08).** Three-region layout, home, Introduction and Switch, the theme
   cookie, Markdown twins and `llms.txt`, the 404, Storybook under `/storybook/` with the old
   URLs redirected, `site-check` passing on `site:dev` and on the built Worker.
2. **Content pipeline (done 2026-12-08).** Page folders globbed into the registry, build-time
   highlighting (Pierre), FF and UI SDK source links, design details, stacked API tables,
   Credits, the footer credit, ⌘K, the mobile rail in a drawer (since replaced by FF's floating
   bar).
3. **Pages.** Seven batches written by agents from [writing site pages](site-pages.md):
   forms (two), navigation, overlays and feedback, foundations, content and chat, charts.
   The home bento and the changelog are done. Still open: Patterns, and moving Storybook's `docs-*` stories
   onto the site's examples (they duplicate FF's demos today).
4. **Cutover (done 2026-12-08).** `site.yml` (was `storybook.yml`) builds both, assembles,
   deploys and runs both checks against ui.celados.com; Release's target is `site`;
   `scripts/site-changed.mjs` covers `site/`, `patterns/` and the site's sources; CI's
   `check` builds the site and runs `site-check` on it; `.storybook/wrangler.jsonc` only serves the static-build e2e.
