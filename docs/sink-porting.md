---
type: Playbook
title: Porting sink tiles
description: >
  How a group of UI SDK sink tiles is ported to the site's /sink route: the
  primitive copied unchanged, the React shell rewritten in Solid 2 on Glaze
  components, the look in StyleX on Glaze tokens, the tone kept as a Glaze theme.
when: >
  Before porting tiles into site/src/sink/, or briefing an agent to.
---

# Porting sink tiles

`/sink` is described in [site](site.md#content-one-source-per-fact) (the Sink bullet). A brief
for an agent porting a batch is this file plus the batch's groups and a dev-server port.

## Context

Glaze (github.com/celados/glaze) is a Solid 2 + StyleX component library on UI SDK
(`@ui-sdk/core`, `@ui-sdk/solid`, official packages at `0.1.0-beta.24`). `site/` is its
documentation site (Solid 2 start mode on a Cloudflare Worker). `/sink` ports the
[UI SDK sink](https://ui-sdk.dev/sink) (Apache-2.0, vercel-labs/ui): a bento of working
surfaces. Upstream is React; each tile is a `definePrimitive` (framework-free, copy it) plus a
React shell (rewrite it).

The two reference tiles, copy their shape exactly:

- `site/src/sink/motion/` — `motion-day`, a custom primitive: `day-plan.ts` (primitive copied
  unchanged + `createParts`), `day.tsx` (Solid shell + StyleX), `index.ts` (the group).
- `site/src/sink/pickers/` — `forms-pickup-time`, built from Glaze components.
- `site/src/sink/types.ts` (the `Tile` / `TileGroup` shape), `tone.ts` (tones), `tile.tsx`
  (the frame; never edit it), `tiles.ts` (collects `./*/index.ts`).

## Setup

1. `git fetch origin && git worktree add .agents/worktrees/sink-<batch> -b sink-<batch> origin/site-sink && cd .agents/worktrees/sink-<batch> && bun run worktree:setup`
   (never switch branches in the main checkout).
2. Upstream source at the pinned tag, outside the repo:
   ```sh
   U=/tmp/vercel-ui-<batch>
   git clone --filter=blob:none --no-checkout https://github.com/vercel-labs/ui "$U"
   git -C "$U" checkout @ui-sdk/solid@0.1.0-beta.24 -- apps/docs/app/sink apps/docs/public
   ```
   Tiles: `$U/apps/docs/app/sink/tiles/<group>.tsx` (+ `<group>.css`, the look you replace).
   The registry array at the end of each file lists `{ id, title, blurb, size, tone, Demo }`.
3. Read, in this order: **`node_modules/solid-js/skills/solid-2.0/SKILL.md` before writing any Solid
   code, every time**, then the repo `AGENTS.md`;
   `skills/glaze/references/ui-sdk.md` §4–5; UI SDK's `node_modules/@ui-sdk/solid/docs/custom-parts.md`
   and `rendering.md`.

## Per group (one folder; touch no shared file)

- `site/src/sink/<group>/index.ts`: default export `{ group, tiles } satisfies TileGroup`,
  `group` the upstream file name; every upstream tile of the file, in upstream order, with upstream `id`,
  `title`, `blurb`, `size` and `tone` unchanged. `uses`: the UI SDK / Glaze names the tile is
  built from (upstream `bento/uses.generated.ts` has the UI SDK ones). The page order is not
  yours: `tiles.ts` arranges the files as upstream's `bento/registry.ts` does (sections,
  interleaved, featured tiles first).
- One `.tsx` per tile (default-exported Demo); a custom primitive in its own `<name>-plan.ts`
  beside it. Helpers or data shared by several tiles of the group go in a file in the group's
  folder. Never import another group's folder; duplicate a small helper instead.
- Already ported, keep as is: `motion-day` (motion), `forms-pickup-time` (pickers).

### The primitive

Copy `definePrimitive({...})` and everything it needs unchanged. Imports become official:
`@ui-sdk/core` (and its entries `/number`, `/date`, `/text-match`, `/gesture`) and `createParts`
from `@ui-sdk/solid/primitive`. Never `@ui-sdk/core/internal/*`. If a primitive only works with
a change, change the minimum and say so in the report.

### The shell (React → Solid 2)

- `class`, not `className`. Lists: `<For each={…} keyed={(x) => x.id}>` — the callback then
  gets an **accessor** (`item()`); default `<For>` (by identity) gets a plain value. Never `.map`
  with `key`.
- A part's state reaches a function child: `{(state) => …}` reading `state.x` where used.
  Never destructure (`({ plans }) =>`): it reads once and rebuilds the child.
- `useState` → `createSignal`; `useMemo` → a function or `createMemo`; `useEffect` is almost
  always demo plumbing: interaction state stays in the primitive's store. Never write a signal
  inside an effect. `createEffect(compute, apply)` is two functions in Solid 2.
- A Solid 2 setter returns the value it set. A callback handed to a UI SDK binder that
  returns `false` cancels the action (`bindHold`'s `onPress: () => setX(false)` rejects the
  press): write callbacks as blocks, `() => { setX(false) }`.
- A key in a primitive's `live` (drag drafts, viewport, hover) is never copied into a signal.
- A dynamic component: `dynamic(() => Comp)` from `@solidjs/web`; JSX types from `@solidjs/web`.
- Per-request state stays in components, never module scope (the page is server-rendered).
- Anything reading `window`/`document`/`Date.now()` during render breaks hydration: compute it
  the same on server and client (fixed demo dates, as upstream mostly does).

### Components

First decide what the tile is. Two kinds, and the look follows from the kind:

- **An ordinary use of a control**: a form, a settings card, a list, a menu, where the control
  looks like itself. `@ui-sdk/react/<x>` used as a finished control (Button, Switch, Select,
  Field, Slider, Menu, Dialog…) → the Glaze styled component `@celados/glaze/<x>` with its data
  props (`skills/glaze/references/catalog.md` lists modules; the props JSDoc in
  `src/components/<x>.tsx` documents them). Upstream's `b-btn` / `b-input` classes are Glaze
  `Button` / inputs. Glaze restyling the control is the point.
- **An expressive block**: the tile's design is one whole, and the control is drawn as part of
  it (a price slider whose accent range and ring thumbs match the histogram above it, an album
  shelf with its own round steps and title, a hero-sized toggle, a hardware patch bay). It keeps
  upstream's look: built from UI SDK's parts (`@ui-sdk/solid/<x>`) with the tile's own StyleX,
  colored with Glaze tokens and regions (a block that is dark in upstream's light page is a dark
  `region(...)` in both modes). Dropping Glaze's styled component into such a block breaks it:
  white thumbs on a dark rail, a range that vanishes, nav buttons from another design. Done:
  `forms-fare-range`, `collections-new-releases`, `forms-auto-check-in`, `drag-patch`.

Glaze restyling is fine; a loss of quality or legibility against upstream is not. When unsure,
compare the pair (Verify): if upstream's block reads as one designed object and the Glaze
control looks pasted in, it is a block.

- A part used free-form (content Glaze's styled layer does not take) → UI SDK's Solid parts
  `@ui-sdk/solid/<x>` styled with the style function `@celados/glaze/stylex/<x>`.
- Icons: Phosphor → the nearest `Icon<Name>` from `@celados/glaze/icons` (list:
  `grep -o "export const Icon[A-Za-z]*" src/components/icons.tsx`). Do not add icons (the
  generated module is shared); list missing ones in the report.
- Images/media from `$U/apps/docs/public` → `site/public/sink/<group>/`.

### The look

StyleX only (`stylex.create` + `{...stylex.props(…)}`), Glaze tokens for every color, radius,
font and duration (`@celados/glaze/tokens.stylex`: `colors`, `brand`, `brandScale`, `font`,
`typography`, `shape`, `motion`). No `.css` files. Map upstream tile vars:
`--tile-ink` → `colors.cardForeground`, `--tile-ink-2/3` → `colors.mutedForeground`,
`--tile-rule` → `colors.border`, `--tile-surface` → `colors.card` or `colors.background`,
`--tile-surface-2` → `colors.muted`, `--tile-accent` → `brand.accent`, `--tile-accent-ink` →
`brand.accentForeground`, `--serif`/`--sans` → `font.sans`, `--mono`/`--pixel` → `font.mono`.
The tile's `tone` does the rest: never hard-code a tone's color. State attributes:
`':is([data-x])'` on the element, `':is([data-x] *)'` from an ancestor.

Brand roles that FF's default brand leaves unset (`brand.soft`, `softActive`, `text`,
`border`, `primary*` are `initial` under `brandDefault`) need the neutral fallback, as Glaze's own
style functions do: `stylex.firstThatWorks(brand.soft, colors.hover)`,
`stylex.firstThatWorks(brand.text, colors.foreground)`.

StyleX traps: any non-prop name inside a `stylex.props(…)` argument (a local arrow
function, a signal, a variable, a module-level lookup table: `size() === 'wide' && s.x`,
`col === status() && s.x`, `hue[current().kind]`, `set.has(x) && s.y`) can fail the build or
the server render (a 500 for the whole page) with `Unsupported expression: Identifier` / `VariableDeclarator`. Read props directly
in the condition, or put the state on a `data-*` attribute and style it with
`':is([data-x])'`; `stylex.create` values must be
literals or same-file constants (no `HOURS.length`, no exported constants).

## Verify (all must pass)

- `bun tooling/site-routes.ts && node_modules/.bin/tsc -p site/tsconfig.json --noEmit`
- `bunx vp fmt site/src/sink/<group>` then `bunx vp run lint` and `bunx vp run deadcode`.
- Dev server on YOUR port only: `nohup bunx vp dev site --port <port> --strictPort > /tmp/sink-<batch>.log 2>&1 & echo $! > /tmp/sink-<batch>.pid`;
  `bun scripts/site-check.ts http://127.0.0.1:<port> --dev --only /sink` must exit 0 (it
  checks `/sink` answers 200, hydrates, and logs no error or diagnostic).
- `bun run site:sink-check http://127.0.0.1:<port> --only <group>- --sheets <dir>` must exit 0
  (every tile renders a demo, light and dark, no error or diagnostic, and the contrast guard
  below holds) and writes contact sheets to look at.
- The contrast guard ([scripts/sink-contrast.ts](../scripts/sink-contrast.ts), run by `site:sink-check`):
  no text under 3:1 against what is painted beneath it, and no slider thumb, slider range,
  switch or checkbox/radio box under 3:1 against its ground (WCAG 1.4.11), light and dark.
  Text between 3:1 and AA (4.5:1) is counted, not failed (`--aa` lists it): most of it is
  muted ink on a muted ground (4.31:1), FF's value. Ink kept faint on purpose (an LCD's
  unlit segments, a picker wheel's receding rows) and FF's control values Glaze carries (the
  hairline box ring, the switch track, the slider's soft fill; measured equal on FF's site) in
  the tiles that use them as they are go in `CONTRAST_EXEMPT` in
  [scripts/sink-check.ts](../scripts/sink-check.ts), each with its reason; an entry that
  matches nothing fails. Fix a tile before exempting it: brand ink for text is
  `stylex.firstThatWorks(brand.text, colors.foreground)` (the accent is a fill color), and a
  receding row stays at `colors.mutedForeground` with at most 0.8 opacity.
- Screenshot each tile (`page.locator('#<tile-id>').screenshot()`) with Playwright
  (`channel: 'chromium'`), light and dark (cookie `glaze-site=mode%3Ddark`), after
  `html[data-hydrated]`; read every image. Fix clipping, overflow, unreadable text.
- Compare each tile with upstream side by side: `bun run site:sink-pairs
  http://127.0.0.1:<port> <dir> --only <group>-` shoots `article[id="<tile-id>"]` on
  https://ui-sdk.dev/sink and on `/sink` (light and dark) at the same 1440px viewport and
  writes sheets of the rows to `<dir>/sheets`; look at every row. Glaze's fonts, radii, palette, tones and component looks are expected; missing rows,
  labels or icons, clipping, lost hierarchy or alignment, weaker contrast and an emptier demo
  are regressions to fix (upstream's tiles do not follow `prefers-color-scheme`, so dark has
  no upstream to compare with). The bento's rows are upstream's 320px: a demo that only fits
  a shorter cell is clipped there.
- Exercise each tile once by pointer and once by keyboard (the tile's blurb names the gesture);
  assert the change (aria-label, value, text).
- At the end kill only the PID you recorded.

## Finish

Commit only your folders (`git add site/src/sink/<group> site/public/sink/<group>`), message
`feat(site): sink <groups>`, then `git fetch origin && git rebase origin/site-sink && git push origin HEAD:site-sink`
(retry the rebase on a race). Remove your worktree and branch. Report: tiles ported per group,
tiles skipped and why, primitives changed, missing icons, Glaze or UI SDK defects found
(component missing a prop, a diagnostic from library code), screenshots' paths.
