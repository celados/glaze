---
type: Playbook
title: Writing site pages
description: >
  How a page of the documentation site is written: its folder, its sources (FF's page and
  craft notes, Glaze's rebuilt demos, the props JSDoc), and the checks it passes.
when: >
  Before adding or rewriting a page under site/src/content/, or briefing an agent to.
---

# Writing site pages

The content model is in [site](site.md). A brief for an agent writing a batch of pages is this
file plus the batch's list of pages (slug, module, FF page) and a dev-server port.

## Context

Glaze (github.com/celados/glaze) is a Solid 2 + StyleX component library on UI SDK. Its design is Fluid Functionalism (FF, MIT, fluidfunctionalism.com, mickadesign/fluid-functionalism pinned at 89025268044ed9986d5c3bb1ace975ccb6355a0d). `site/` is the new documentation site (Solid 2 start mode on a Cloudflare Worker), skeleton after FF's site. The owner decided: FF's content is reused, credited (FF's prose, section structure, demo scenarios and design notes carry over); code samples, props/API, install steps and the site identity are Glaze's own. Never describe FF's React/Radix/Base UI/shadcn mechanics as Glaze's.

Pages fill the column; the chrome around them (rail, panel, drawer, page header) is ported from FF and accepted against it: [site chrome](site.md#chrome-ported-from-ff-accepted-against-ff).

## Setup

1. `git fetch origin && git worktree add .agents/worktrees/site-<batch> -b site-<batch> origin/main && cd .agents/worktrees/site-<batch> && bun run worktree:setup` (never switch branches in the main checkout).
2. Read: `docs/site.md` (content model), `site/src/content/types.ts`, and the reference page `site/src/content/switch/` (meta.ts, page.ts, examples/) plus `site/src/routes/docs/switch.tsx`. Copy that shape exactly.
3. **Read `node_modules/solid-js/skills/solid-2.0/SKILL.md` before writing any Solid code, every time**. Glaze's own rules: repo `AGENTS.md`.

## Per page (one folder each; touch no shared file)

- `site/src/content/<slug>/meta.ts`: `{ title, module, ff?, sdk? }` (`satisfies PageMeta`). `module` is the public module id from `scripts/discovery-groups.json` (description and rail group come from it). `ff` = FF docs slug when FF has that page. `sdk` = UI SDK component slug when `node_modules/@ui-sdk/solid/docs/components/<sdk>.md` exists. A page for a style-function-only module (e.g. `stylex/button`) uses that module id and a plain title (`Button`). Modules of the `support` group are not in the rail: give such a page an explicit `group`. `group` and `description` override the module's.
- `site/src/content/<slug>/examples/<name>.tsx`: one default-exported component per example. Imports ONLY `@celados/glaze/*`, `@ui-sdk/solid/<name>` (free-form content the styled layer does not cover: UI SDK's parts with Glaze's `@celados/glaze/stylex/<name>`, as an app writes it — see AGENTS.md, Layers), `solid-js`, `@solidjs/web`, `@stylexjs/stylex`. Prefer the styled component when it fits. Inline any demo data (never import `verification/`, `stories/` or relative `src/`). It must paste into an app unchanged. Keep examples short; a layout wrapper with a small `stylex.create` is fine.
- `site/src/content/<slug>/page.ts`: `DocPageData`, default export; each example as `{ Component, code }` with `import x from './examples/x.tsx?code'`, plus `caption` when FF's demo has one (the centered line under its frame). The frame (Preview / Code tabs, Inspect, the stage) is `components/preview.tsx`, FF's ComponentPreview; a demo brings no frame or caption of its own. Where FF's frame has them: `replay` (a Replay button that remounts the demo; a string names it), `expandable` (Expand to a full-window layer), `stage` (`padding`, `minHeight`, `height`, `align`: FF's `padding`, `minHeightClass` and `align`). A section's `playground` (`site/src/content/<slug>/playground.tsx`: `Component`, `controls`, `initial`, `code(values)`) is FF's playground: its controls sit in the right rail on wide screens and under the frame otherwise, and X shuffles them.
- A demo page is an oracle scenario: `demoPage('<slug>', [FF's section titles both pages share], { ff })` in `site/oracle/pairs.ts` compares each shared section's frame and stage (`--pages demo:<slug>`).
- `site/src/routes/docs/<slug>.tsx`: copy switch.tsx, change slug and import.

## Content sources, in order

1. FF's page for the component: `ctx read https://www.fluidfunctionalism.com/docs/<ff>.md` (prose, sections, props) and its source `ctx read gh://mickadesign/fluid-functionalism/89025268044ed9986d5c3bb1ace975ccb6355a0d/app/docs/<ff>/page.tsx` (section order, demo content). Keep FF's section order and titles, FF's wording where it is true of Glaze.
2. FF's design notes: `ctx read gh://mickadesign/fluid-functionalism/89025268044ed9986d5c3bb1ace975ccb6355a0d/skills/fluid-functionalism/references/craft.md --section '<Component>'` → the page's `design` bullets. Keep the values and the feel; verify each claim against Glaze's source (`src/styles/<name>.stylex.ts`, `src/stylex/<name>.ts`, `src/motion/fluid/<name>.ts`, `src/components/<name>.tsx`) and drop or correct what Glaze does differently; drop FF-implementation mechanics (Radix, Base UI flavors, React hooks, Tailwind).
3. Glaze's existing rebuild of FF's demos: `stories/fluid/<name>-docs.tsx` and `verification/fluid/docs-data/<name>.ts` (already Glaze code; port them into standalone examples), then `stories/fluid/<name>-cases.tsx` / `*.stories.tsx` for Glaze-only states worth a section (only a few, the ones an app developer needs: e.g. controlled, sizes, colors, forms).
4. API: the component's props types in `src/components/<name>.tsx` (the `<Name>Own` type and its JSDoc) and style-function options in `src/stylex/<name>.ts`. List Glaze's own props, props it withholds (`children` etc.) or re-defaults; set `sdk` on each part that takes the rest verbatim from UI SDK. One `ApiPart` per public part that has Glaze-specific props; for style-function modules document the function and its options.
5. A component without an FF page: write the page in FF's voice from UI SDK's page (`node_modules/@ui-sdk/solid/docs/components/<name>.md`), the component JSDoc and its stories; no `ff` in meta.

Writing: plain, short, concrete; Markdown in `text`, `intro`, `design`, descriptions. No marketing.

Scrolling: every region of a page or demo that can overflow scrolls in Glaze's ScrollArea (`@celados/glaze/scroll-area`: give the root a size; with a capped height, make the root a flex column and the viewport `flexGrow: 1, minHeight: 0, height: 'auto'`), never the platform scrollbar. A strip moved by its own controls may hide the bar (`scrollbarWidth: 'none'` beside the overflow). The lint `glaze-repo/native-scroll` flags an `overflow: auto | scroll` that does neither, and `site-check` fails on any element showing a native scrollbar (`tests/native-scrollbars.ts`), on every page and in the popups a component page opens.

Scrolling: every region of a page or demo that can overflow scrolls in Glaze's ScrollArea (`@celados/glaze/scroll-area`: give the root a size; with a capped height, make the root a flex column and the viewport `flexGrow: 1, minHeight: 0, height: 'auto'`), never the platform scrollbar. A strip moved by its own controls may hide the bar (`scrollbarWidth: 'none'` beside the overflow). The lint `glaze-repo/native-scroll` flags an `overflow: auto | scroll` that does neither, and `site-check` fails on any element showing a native scrollbar (`tests/native-scrollbars.ts`), on every page and in the popups a component page opens.

## Verify (all must pass)

- `node_modules/.bin/tsrs -p site/tsconfig.json --noEmit`
- `bunx vp fmt site` then `bunx vp lint site` (no new findings) and `node scripts/lint-patterns-boundary.mjs`
- Dev server on YOUR port only: `nohup bun run site:dev -- --port <port> --strictPort > /tmp/site-<batch>.log 2>&1 & echo $! > /tmp/site-<batch>.pid`; then `bun scripts/site-check.ts http://127.0.0.1:<port> --dev` must pass (it fails on page/console errors and on Solid diagnostics outside `tests/diagnostics/allowlist.ts`). A diagnostic coming from Glaze's library code rather than your example: do not allowlist it, report it.
- Look at every page you wrote: screenshot it full-page in light and dark with Playwright (`channel: 'chromium'`, set cookie `glaze-site=mode%3Ddark` on the URL for dark; wait for `html[data-hydrated]`) and read the images. Fix anything clipped, overflowing, empty or unstyled. Interact with each live example once (open the popup, toggle, type).
- Site chrome, doc-page frames and demos are accepted only by the design oracle's report: `bun scripts/site-oracle.ts http://127.0.0.1:<port> --pages <ids>` shows no undeclared failure for what you changed ([site design oracle](site.md#design-oracle)). A page with a new chrome element or state adds its pair to `site/oracle/pairs.ts`.
- Screenshot tip: hide `pre` with injected CSS for a pass over the live examples alone; the code is checked once.
- Write example files with your file-writing tool, not a shell heredoc: template literals (`${…}`) in a heredoc trip the shell safety check.
- At the end kill only the PID you recorded (never `pkill`, `pkill -f`, `killall` or kill by port: other agents' servers run on the same machine). The recorded PID is the `bun run` wrapper; its children (`vp dev`, workerd) can outlive it. Kill the wrapper's children first (`pgrep -P <pid>`, recursively), then the wrapper, and confirm with `lsof -nP -iTCP:<port> -sTCP:LISTEN` that nothing of yours still listens: a survivor is killed by its PID after checking its command path is inside your worktree.

## Finish

Commit your folders and routes only (`git add site/src/content/<slugs> site/src/routes/docs/<slugs>.tsx`), message `feat(site): <batch> pages`, then `git fetch origin && git rebase origin/main && git push origin site-<batch>:main` (retry the rebase on a race). Then `git worktree remove` your worktree and delete the branch. Report: pages added, judgment calls (dropped FF claims, Glaze-only sections), any Glaze bug or diagnostic found, anything left undone.
