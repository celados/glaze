# Progress on UI SDK

> Task 3 (2026-11-14): the look is `src/stylex/progress.ts` (`@celados/glaze/stylex/progress`,
> `progressStyle(options)` → one function per part (root, label, value, track, indicator, status and the ring's circle, circleSvg, circleTrack, circleArc) and `progressStyleList` (options `size`, `color`, `highContrast`, `inline`, `orientation`, `circleSize`, `circleThickness`, `percent`)); the component imports public layers only, and
> `stories/fluid/progress-composed.tsx` builds it from the public layers.

<!--
Component card (plan §7.1) and, once the work is done, the component's record (conventions §12).
`bun scripts/migration-card.mjs progress` fills the derived parts; the dispatcher fills the rest
before dispatch; the implementer keeps it as the record and fills the sections marked
"Implementer". This is the only document a component PR writes.
-->

Branch `next-port/progress` off `next` (`f0331424`, rebased onto `0b9b47ab` after Field #359 merged), `@ui-sdk/core` and `@ui-sdk/solid`
`0.1.0-beta.1`, Solid `2.0.0-rc.21`, Chrome for Testing (`channel: 'chromium'`), 2026-11-14. The
old component is the Ark/Zag Progress of `next` (`src/components/progress.tsx`, the JavaScript
spring in `src/motion/fluid/progress.ts`).

## Card (dispatcher)

| Field            | Value                                                    |
| ---------------- | -------------------------------------------------------- |
| UI SDK entry     | `@ui-sdk/solid/progress`                                 |
| UI SDK docs page | `node_modules/@ui-sdk/solid/docs/components/progress.md` |
| Twin             | Switch (a simple control)                                |
| Budget           | S (1 points, plan §7.3)                                  |
| Styled file      | `src/components/progress.tsx`                            |
| Style files      | `src/styles/progress.stylex.ts`                          |
| Motion files     | `src/motion/fluid/progress.ts`                           |
| Seam to add      | `src/primitives/progress.ts`                             |

**Oracle** (read for what they achieve, not their structure):

- Stories: `stories/fluid/progress.stories.tsx`
- Tests: `tests/storybook/progress.spec.ts`, `tests/storybook/root-provider-navigation.spec.ts`

**Old gate entries** (dropped automatically once `map/progress.json` lists the export; read them
for the keys Glaze owned and why):

- `scripts/generate-machine-props-check.mjs:143: 'progress#Progress': {},`

**Legacy ledger rows** this component's rebuild removes (each file is rebuilt, moved into your
own files, or no longer coupled; `bun run migration:regen` drops its line):

- `src/components/progress.tsx`
- `src/styles/progress.stylex.ts`
- `tests/storybook/progress.spec.ts`

**Legacy-layer files that stay** until Phase 5 (the headless layer, `src/headless/**`,
`tests/headless/**`): do not edit or remove them; their ledger lines stay.

- none

**Call sites** to update (library files in `src/`, patterns, stories, examples; each imports
the styled module or its headless component):

- `examples/studio/src/pages/home.tsx`
- `examples/studio/src/settings-pages.tsx`
- `patterns/blocks/upload-queue/index.tsx`
- `stories/fluid/progress.stories.tsx`
- `stories/fluid/root-provider-navigation-cases.tsx`
- `stories/foundations/color.stories.tsx`

**Depends on / used by**: composes none; composed by none.

**Dispatcher additions**: read `meter.md` too and record which old uses are really meters; twin
Switch for structure and typing, Collapsible and Accordion for CSS motion and timing tests; budget
S; linear and circular, determinate and indeterminate, value label and format, RTL, forced colors,
reduced motion, server HTML. **Look acceptance**: every existing story within 0.5px of
`origin/next` on the production build, in each state, table published below. Motion: rebuild
`src/motion/fluid/progress.ts` in CSS with the generated tokens, a literal with no token as a
ratio of a token; timing tests by the canonical snippet (computed duration and both bounds),
proved with a too-fast and a 10×-slow mutation. `progress.stylex.ts` must not select on
`data-orientation`.

## Verdict

- **Rebuilt the UI SDK way.** `Progress`, `ProgressLabel`, `ProgressValue`, `ProgressTrack` and
  `ProgressIndicator` are UI SDK's parts with their props verbatim (the SDK props gate checks
  each); Glaze adds its look props (`size`, `color`, `highContrast`, `inline`, `orientation`,
  `styles`). UI SDK's Progress has no controller, so there is none to re-export.
- **The ring is rebuilt on UI SDK's parts.** UI SDK has no circular part; `ProgressCircle` is
  UI SDK's `ProgressTrack` as the Spinner's box holding an svg ring, with UI SDK's
  `ProgressIndicator` rendered as the arc's `<circle>` through `render`. Its arc length reads
  the indicator's state (`percent`), the one value CSS cannot take (below).
- **No JavaScript motion.** The fill and the arc spring on CSS transitions over the generated
  `moderate` spring tokens; the sweeps are CSS animations whose 2s and 4s are ratios of the slow
  tier's CSS time. `src/motion/fluid/progress.ts` (`@celados/glaze/motion/progress`) is deleted.
- **The look is unchanged**: all 88 box rows of the 8 old stories, with and without reduced
  motion, are Δ0 px against `origin/next`'s production build ([table](#look-acceptance)).
- **Value changes are announced politely** (R22, experience): a visually hidden
  `aria-live="polite"` node beside the root, outside the progressbar, says the root's value text
  after each change, as the old value text did ([below](#the-polite-announcement-r22)).
- **An indeterminate progress given a value lands on it at once**, bar and ring (R26, dispatcher's
  decision after review): the indicator is rendered anew when indeterminacy flips; changes between
  values keep the spring.
- The studio's storage `Meter` is a meter, not progress: a Gap (a styled Meter on UI SDK's
  `meter`), not built here.

## Requirements (implementer)

| #   | Requirement (from the old component)                                                                                                                                  | Experience or mechanism | How it is met on UI SDK (or dropped / needs dispatcher decision)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Test                                                                                                                                                                                                 |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Bar: a 6px capsule in the ink at 15%, a full-size fill in the solid ink (brand primary first) slid in by the remaining share, never scaled                            | experience (design)     | Met. UI SDK's inline `width` on the indicator is held at the track's size by `min-width` / `max-width: 100%`; `transform: translateX(calc(var(--progress-value) - 100%))` slides it. `--progress-value` is UI SDK's, on the root, inherited. Boxes Δ0 against `origin/next`                                                                                                                                                                                                                                                                                          | spec "a 6px capsule…", "empty, partial and complete…"; look table                                                                                                                                    |
| R2  | Label and value on one row above the bar (the Slider's label row: 13px, value muted and tabular)                                                                      | experience (layout)     | Met: `ProgressLabel`, `ProgressValue` styled as before; the row is the app's (as before)                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | spec "a 6px capsule…"; look table                                                                                                                                                                    |
| R3  | A value change slides the fill on the `moderate` spring, interruptible, landing exactly on the value                                                                  | experience (motion)     | Met: `transition: transform` on `motion.moderateSpringDuration` / `moderateSpringEasing`                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | spec "at 1× / 5× the fill and the arc spring…" (computed duration, no delay, both bounds), "at 5× … values between"                                                                                  |
| R4  | The first value is placed without motion (mount and hydration)                                                                                                        | experience (motion)     | Met: a CSS transition never runs on an element's first style; the server HTML carries `--progress-value` and the indicator's width                                                                                                                                                                                                                                                                                                                                                                                                                                   | spec "the first value is placed without motion"; hydration spec (every frame through hydration at 40% / 60)                                                                                          |
| R5  | Reduced motion: a value change lands at once                                                                                                                          | experience (motion)     | Met: `transition-property: none` under `prefers-reduced-motion`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | spec "a value change lands at once"                                                                                                                                                                  |
| R6  | Unknown amount: a 40% pill crosses the track, FF spinner's 2s ease-in-out, forever                                                                                    | experience (motion)     | Met on `[data-indeterminate]`: the same keyframes; 2s as `calc(slowDuration * 25 / 3)` (240ms × 25/3 = 2000ms exactly, scales with tempo and `motionTheme()`)                                                                                                                                                                                                                                                                                                                                                                                                        | spec "has no value, and a 40% pill sweeps…"; look table at 0 and 700ms                                                                                                                               |
| R7  | Reduced motion, unknown amount: the pill rests 30% in and pulses (opacity 0.4)                                                                                        | experience (motion)     | Met: `inset-inline-start: 30%` and the pulse; the rest pose is `transform: none` (Gaps 5)                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | spec "an unknown amount rests in the middle…"; look table (reduced)                                                                                                                                  |
| R8  | `orientation="vertical"`: the capsule stands (6px × ≥96px, grows), centered between label and value, filled from the bottom                                           | experience (layout)     | Met as Glaze's own `orientation` look prop (UI SDK's Progress has none), passed to the track and indicator through a look context; no `data-orientation` attribute and no selector on one                                                                                                                                                                                                                                                                                                                                                                            | spec "orientation=\"vertical\"…", "a value set from outside…"; look table                                                                                                                            |
| R9  | Vertical unknown amount: the pill sweeps upward (and pulses in place under reduced motion)                                                                            | experience (motion)     | Met (old style carried over); new story `VerticalIndeterminate`, the old component had none                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | spec "standing, the pill sweeps upward…"                                                                                                                                                             |
| R10 | Ring: the Spinner's box (the density's control height, or `size` px), 3px (`thickness`), round caps, track ring in the ink at 15%, arc in ink from the top, clockwise | experience (design)     | Met: `ProgressCircle` (`size`, `thickness` kept); the arc is UI SDK's indicator as `<circle pathLength="100">`, `rotate(-90deg)`                                                                                                                                                                                                                                                                                                                                                                                                                                     | spec "on the Spinner's box…"; look table                                                                                                                                                             |
| R11 | The arc's length springs on `moderate` to the value                                                                                                                   | experience (motion)     | Met: `stroke-dashoffset: calc(100 - var(--progress))` with `--progress` from the indicator's state (`percent`) through a dynamic StyleX style, transitioned on the moderate spring tokens. Not `--progress-value`: an SVG length percentage is of the viewport's diagonal, so a dash cannot read it                                                                                                                                                                                                                                                                  | spec "at 1× / 5× …spring…", "at 5× … the arc with it"                                                                                                                                                |
| R12 | An empty ring draws no arc (round caps would show a dot)                                                                                                              | experience (design)     | Met: `opacity: 0` at percent 0 (Zag: value 0)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | spec "on the Spinner's box…"                                                                                                                                                                         |
| R13 | Unknown amount on the ring: the Spinner's 2s travel and 4s dash breathing (15 to 40 hundredths)                                                                       | experience (motion)     | Met: same keyframes; 2s and 4s as `slowDuration × 25/3` and `× 50/3`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | spec "at 1× / 5× the ring travels and breathes…" (computed durations at both tempos)                                                                                                                 |
| R14 | Reduced motion on the ring: a pulse, no travel                                                                                                                        | experience (motion)     | Met                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | spec "…the ring pulses in place"                                                                                                                                                                     |
| R15 | `inline`: label and value beside the ring, centered                                                                                                                   | experience (layout)     | Met (own prop on `Progress`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | spec "on the Spinner's box…"; look table                                                                                                                                                             |
| R16 | `size`, `color`, `highContrast` on the root                                                                                                                           | experience (design)     | Met (own props, unchanged)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | spec "native attributes…" (`color="danger"` differs from the ink); typecheck                                                                                                                         |
| R17 | Right to left (UI SDK: "fill the track from the right")                                                                                                               | experience (layout)     | Met, new: the fill slides from the right and the sweep runs leftward under an ancestor `[dir="rtl"]` (not `:dir()`). The old component filled from the left in either direction                                                                                                                                                                                                                                                                                                                                                                                      | spec "right to left the fill…", "right to left the pill…"; contract runs ltr and rtl                                                                                                                 |
| R18 | Forced colors: track and fill must not become one color                                                                                                               | experience (design)     | Met: track `Canvas` with a 1px `CanvasText` outline, fill and arc `Highlight`, ring track `GrayText`                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | spec "in forced colors…"                                                                                                                                                                             |
| R19 | The value text: the formatted percent; empty while indeterminate                                                                                                      | experience (feedback)   | Met by UI SDK's `ProgressValue` (and `format`, `locale`, `getValueLabel`, `min` / `max`, new)                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | spec "min / max, a unit format…"; contract                                                                                                                                                           |
| R20 | An unknown amount has no value (`aria-valuenow` absent)                                                                                                               | experience (feedback)   | Met by UI SDK                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | contract "an unknown amount has no value"                                                                                                                                                            |
| R21 | The `progressbar` role on the track (bar) or the svg (ring), named by its value text when unlabeled                                                                   | mechanism               | Dropped: UI SDK's root is the progressbar, named by `ProgressLabel` or `aria-label` (call sites moved `aria-label` to the root; the color story gained one)                                                                                                                                                                                                                                                                                                                                                                                                          | contract (role, name, value per scenario)                                                                                                                                                            |
| R22 | Value changes are announced politely (the old value text was `aria-live="polite"`)                                                                                    | experience (feedback)   | Met (review of #363 reclassified it: `aria-valuetext` is read on demand and a `progressbar` is no live region, W3C ARIA25). `Progress` renders a visually hidden `aria-live="polite" aria-atomic="true"` span (`data-slot="progress-status"`) as the root's next sibling, outside the progressbar's presentational children; [details](#the-polite-announcement-r22)                                                                                                                                                                                                 | spec "the announcement" (3 tests); hydration spec (empty after hydration, `80%` after Set 80)                                                                                                        |
| R23 | `Progress.RootProvider`, `useProgress`, `useProgressContext`, `Progress.Context`, `defaultValue`, `onValueChange`, `translations`, `ids`                              | mechanism               | Dropped: UI SDK's Progress displays the app's `value` and has no controller; the old RootProvider story is `OutsideValue` (the app's signal, a button outside sets it)                                                                                                                                                                                                                                                                                                                                                                                               | spec "a value set from outside…"; look table (`root-provider` ↔ `outside-value`)                                                                                                                     |
| R24 | `attachFluidProgress` (`@celados/glaze/motion/progress`), the JavaScript spring                                                                                       | mechanism               | Dropped: CSS transitions on the spring tokens                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | R3, R11                                                                                                                                                                                              |
| R25 | `data-orientation`, `data-state`, `data-value`, `data-max`, `--percent`                                                                                               | mechanism               | Dropped: UI SDK's `data-indeterminate` / `data-progressing` / `data-complete`, ARIA and `--progress-value` (map `attributes`)                                                                                                                                                                                                                                                                                                                                                                                                                                        | n/a                                                                                                                                                                                                  |
| R26 | An indeterminate bar or ring given a value: the old spring reset and the fill **jumped** to the value                                                                 | experience (motion)     | Met (dispatcher, 2026-11-14): the indicator (bar and arc) is rendered anew when indeterminacy flips (`PerState`, a `Show` on `value == null`), and an element's first style never transitions, so the value lands at once; changes between values keep the spring. Correction: the earlier record said the bar slid from the sweep's pose; it did not (it already landed at once: the R26 mutation's failing frame has fill 60). Only the ring ran back: first frame `aria-valuenow="60"`, dasharray `100 100`, offset 0 (a full ring), then the offset sprang to 40 | spec "a value given 0 / 700 / 1500ms into the sweep lands at once…" (every frame from the click: fill 60, offset 40, dasharray `100px, 100px`; then Advance springs both); "a value ends the sweep…" |

### The polite announcement (R22)

What `origin/next` announced (read from its source, not assumed): Zag's `getValueTextProps()` put
`aria-live="polite"` on the visible value text (`Progress.ValueText`), a sibling of the
progressbar track, whose text was `percentAsString` (empty while indeterminate). So it announced
every change of the visible value text, without throttling or stepping, only when the app
rendered `ValueText`, and the app could opt out with its own `aria-live="off"` (its props won).

Now:

- **Where**: `Progress` renders `<span aria-live="polite" aria-atomic="true"
  data-slot="progress-status">` as the root's next sibling. It cannot be inside the root: the root
  is the `progressbar`, whose children are presentational. It is visually hidden always (a 1px
  clipped absolute box, out of the flow): its text is the value the visible `ProgressValue`
  already shows, so it is the duplicate and only it speaks; the visible value, inside the
  progressbar, is read with the progressbar on demand. No `status` role: the old node was a plain
  live region, and `tests/storybook/pending-values.ts` counts `role="status"` nodes as its
  loading fallback (Gaps).
- **What**: the root's `aria-valuetext` after the change (the formatted value, or
  `getValueLabel`'s text), so the announcement and the on-demand reading agree.
- **When**: after every change of `value` once mounted, as before: no throttle (the old one had
  none, and a polite region does not interrupt). Never at mount or hydration (empty in the
  server HTML and after hydration). Indeterminate clears it (nothing is said, as the old empty
  text said nothing); the next value is said; completion is said as its value (`100%`).
- **Opt-out**: as before. It speaks only while a `ProgressValue` is mounted (a bar or ring that
  shows no value says nothing), and `<ProgressValue aria-live="off" />` silences it.

### Dispatcher decisions applied

1. **An indeterminate progress given a value** (R26): lands on the value with no transition, bar
   and ring; later changes spring. Built as above; the `Resolve` story gained Advance (after
   Unknown, so the contract's Tab order Resolve → Unknown still passes over the bars).

## Look acceptance

Production Storybook builds of `origin/next` (`f0331424`; Field's merge `0b9b47ab` changes none of the files Progress renders with: its component, styles, tokens, color and size themes, the review stage, `.storybook`) and this branch (rebased), Chrome for Testing,
viewport 1000 × 800, `document.fonts.ready`, every CSS animation paused at 0ms, and again at
700ms (full motion), which puts both sweeps mid-flight. Old parts by their Ark attributes
(`[data-progress-root|label|value-text|track|circle|range|circle-track|circle-range]`), new by
`data-slot` (`progress`, `-label`, `-value`, `-track` (the bar's track or the ring's box), the
`div` and `circle` indicator, the svg's track `circle`). Max |Δ| over x, y, width and height of
every box. Script below (not committed: its selector maps are Progress's own, and a shared
comparison tool is a separate harness task).

| Story                                        | Motion  | Boxes compared (root / label / value / track / fill / ring / arc) | Max Δ (px) |
| -------------------------------------------- | ------- | ----------------------------------------------------------------- | ---------- |
| Linear                                       | full    | 1 / 1 / 1 / 1 / 1 / – / –                                         | 0          |
| LinearValues                                 | full    | 3 / 3 / 3 / 3 / 3 / – / –                                         | 0          |
| Vertical                                     | full    | 1 / 1 / 1 / 1 / 1 / – / –                                         | 0          |
| Indeterminate (0ms and 700ms into the sweep) | full    | 1 / 1 / 1 / 1 / 1 / – / –                                         | 0          |
| Animated                                     | full    | 2 / 2 / 2 / 2 / 1 / 1 / 1                                         | 0          |
| Circular                                     | full    | 3 / 3 / 3 / 3 / – / 3 / 3                                         | 0          |
| CircularIndeterminate (0ms and 700ms)        | full    | 1 / 1 / 1 / 1 / – / 1 / 1                                         | 0          |
| RootProvider ↔ OutsideValue                  | full    | 1 / 1 / 1 / 1 / 1 / – / –                                         | 0          |
| each of the 8 above                          | reduced | the same boxes                                                    | 0          |

88 rows at 0ms (both motion settings), 44 at 700ms (full motion), all 0. Re-run after the review
fixes (the status node, the per-state indicator) on this branch's production build against the
same `origin/next` build: 88 + 44 rows, max Δ 0 px. The first comparison found one failure, fixed before this
table: under reduced motion the indeterminate pill sat a whole pill's width left of 30% in, because
its `transform` still slid it (Gaps 5; R7).

Re-run: `bun run storybook:build` on each tree, then
`node compare.mjs <old storybook-static> <new storybook-static> 0 out-0.json` and the same with
`700` (exit 1 on any Δ > 0.5px). It serves both builds in process.

```js
// Compares Progress boxes between two Storybook production builds, served in
// process. Usage: node compare.mjs <old storybook-static> <new storybook-static> <ms into the sweeps> <out.json>
import { chromium } from '@playwright/test'
import { createReadStream, existsSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'

const [oldDir, newDir, at, out] = process.argv.slice(2)
const types = {
	'.html': 'text/html',
	'.js': 'text/javascript',
	'.mjs': 'text/javascript',
	'.css': 'text/css',
	'.json': 'application/json',
	'.svg': 'image/svg+xml',
	'.woff2': 'font/woff2',
	'.png': 'image/png',
}
const serve = (dir) =>
	new Promise((resolve) => {
		const server = createServer((req, res) => {
			let file = join(
				dir,
				decodeURIComponent(new URL(req.url, 'http://x').pathname),
			)
			if (existsSync(file) && statSync(file).isDirectory())
				file = join(file, 'index.html')
			if (!existsSync(file)) return void res.writeHead(404).end()
			res.writeHead(200, {
				'content-type': types[extname(file)] ?? 'application/octet-stream',
			})
			createReadStream(file).pipe(res)
		})
		server.listen(0, '127.0.0.1', () =>
			resolve([server, `http://127.0.0.1:${server.address().port}`]),
		)
	})
const stories = [
	['linear', 'linear'],
	['linear-values', 'linear-values'],
	['vertical', 'vertical'],
	['indeterminate', 'indeterminate'],
	['animated', 'animated'],
	['circular', 'circular'],
	['circular-indeterminate', 'circular-indeterminate'],
	['root-provider', 'outside-value'],
]
const oldParts = {
	root: '[data-progress-root]',
	label: '[data-progress-label]',
	value: '[data-progress-value-text]',
	track: '[data-progress-track], [data-progress-circle]',
	fill: '[data-progress-range]',
	ring: '[data-progress-circle-track]',
	arc: '[data-progress-circle-range]',
}
const newParts = {
	root: '[data-slot="progress"]',
	label: '[data-slot="progress-label"]',
	value: '[data-slot="progress-value"]',
	track: '[data-slot="progress-track"]',
	fill: 'div[data-slot="progress-indicator"]',
	ring: '[data-slot="progress-track"] svg > circle:not([data-slot])',
	arc: 'circle[data-slot="progress-indicator"]',
}
async function boxes(page, base, id, parts, reduced) {
	await page.emulateMedia({
		reducedMotion: reduced ? 'reduce' : 'no-preference',
	})
	await page.goto(`${base}/iframe.html?id=fluid-progress--${id}&viewMode=story`)
	await page.waitForSelector('[data-ready]')
	await page.evaluate(() => document.fonts.ready)
	await page.waitForTimeout(600)
	return page.evaluate(
		([parts, at]) => {
			for (const a of document.getAnimations()) {
				a.pause()
				a.currentTime = at
			}
			const r = {}
			for (const [name, sel] of Object.entries(parts))
				r[name] = [...document.querySelectorAll(sel)].map((e) => {
					const b = e.getBoundingClientRect()
					return [b.x, b.y, b.width, b.height].map(
						(v) => Math.round(v * 100) / 100,
					)
				})
			return r
		},
		[parts, Number(at)],
	)
}
const [oldServer, oldURL] = await serve(oldDir)
const [newServer, newURL] = await serve(newDir)
const browser = await chromium.launch({ channel: 'chromium' })
const page = await browser.newPage({ viewport: { width: 1000, height: 800 } })
const rows = []
let worst = 0
for (const reduced of Number(at) === 0 ? [false, true] : [false])
	for (const [o, n] of stories) {
		const a = await boxes(page, oldURL, o, oldParts, reduced)
		const b = await boxes(page, newURL, n, newParts, reduced)
		for (const part of Object.keys(oldParts)) {
			const x = a[part],
				y = b[part]
			if (x.length === 0 && y.length === 0) continue
			let delta = x.length === y.length ? 0 : Infinity
			for (let i = 0; i < Math.min(x.length, y.length); i++)
				for (let k = 0; k < 4; k++)
					delta = Math.max(delta, Math.abs(x[i][k] - y[i][k]))
			worst = Math.max(worst, delta)
			rows.push({
				story: o,
				reduced,
				part,
				count: `${x.length}/${y.length}`,
				delta,
				old: JSON.stringify(x),
				new: JSON.stringify(y),
			})
		}
	}
await browser.close()
oldServer.close()
newServer.close()
writeFileSync(out, JSON.stringify(rows, null, 1))
for (const r of rows)
	console.log(
		`${r.delta > 0.5 ? 'FAIL' : 'ok  '} ${r.story}${r.reduced ? ' (reduced)' : ''} ${r.part} ${r.count} Δ${r.delta}${r.delta > 0.5 ? `\n   old ${r.old}\n   new ${r.new}` : ''}`,
	)
console.log(`rows ${rows.length}, worst ${worst}`)
process.exit(worst > 0.5 ? 1 : 0)
```

## What was built (implementer)

- `src/primitives/progress.ts`: the seam (the five parts and the types).
- `src/components/progress.tsx`: `Progress` (through `oncePending` on `value`, with the
  `ProgressLookContext` for `orientation`, indeterminacy and the announcement; it renders the
  polite live node beside the root), `PerState` (renders the indicator anew when indeterminacy
  flips), `ProgressLabel`, `ProgressValue`, `ProgressTrack`,
  `ProgressIndicator` (withholds `children`), `ProgressCircle` (UI SDK's `ProgressTrack` props,
  own `size`, `thickness`, `styles`, withholds `children`). Re-exports the types
  `GaugeLabelDetails`, `NumberFormat`, `ProgressState`, `ProgressStatus`, `ProgressValueState`
  and its own `ProgressOrientation`.
- `src/styles/progress.stylex.ts`: every state on `[data-indeterminate]`, an ancestor
  `[dir="rtl"]`, `@media (prefers-reduced-motion)` and `@media (forced-colors)`; the fill on
  UI SDK's `--progress-value`; motion only from `motion.*` tokens.
- `src/motion/fluid/progress.ts`: deleted (the public `@celados/glaze/motion/progress` goes with
  it; recorded in `map/progress.json` `hooks`).
- Stories: `stories/fluid/progress.stories.tsx` and `progress-cases.tsx`; the 7 old stories
  keep their ids and markup, `RootProvider` becomes `OutsideValue`, new `VerticalIndeterminate`,
  `Resolve`, `Rtl`, `Formats`, `NativeProps`.
- Tests: `tests/storybook/progress.spec.ts` (look, motion and timing, reduced motion, forced
  colors, RTL, options, native props, leaks), `tests/conformance/progress.contract.ts` (7
  scenarios × ltr and rtl; no `checkPattern`, which has no progressbar pattern),
  `tests/ssr/hydration/components/progress.{tsx,spec.ts}`, the pending-values pair.
- Registry: `map/progress.json` (exempts `ssr`: the hydration spec asserts the server HTML),
  `dom-contract/progress.json` (one `glaze` row: the ring's svg and its variables).
- Upstream draft: `upstream/progress-server-label.issue.md` (below, Gaps).
- Call sites: `examples/studio/src/pages/home.tsx`, `examples/studio/src/settings-pages.tsx`,
  `patterns/blocks/upload-queue/index.tsx` (the `aria-label` moved from the track to the root),
  `stories/foundations/color.stories.tsx` (gained an `aria-label`: the old bar was named by its
  value), my blocks in `stories/fluid/root-provider-navigation-cases.tsx` and
  `tests/storybook/root-provider-navigation.spec.ts` (removed; `OutsideValue` and its test
  replace them), `tests/foundations-status.spec.ts` (`[data-progress-track]` →
  `[data-slot="progress-track"]`), my fixture and assertion in `scripts/verify-consumers.mjs`.
- Withheld keys: `ProgressIndicator` and `ProgressCircle` `children` (no content of their own).
  `Progress` withholds nothing.
- The catalog purpose ("Determinate or indeterminate progress bar or ring.") is still true.

## Mutations (implementer)

Each mutation was applied, the claiming tests run (dev server), then restored. Timing mutations
scale the duration in `src/styles/progress.stylex.ts`, so they apply at both tempos.

| Claim                                  | Mutation                                                     | Test                                                                                                 | Result          |
| -------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- | --------------- |
| R1 the fill slides by the value        | indicator `transform` default → `none`                       | "a 6px capsule…", "empty, partial and complete…"                                                     | red (2 failed)  |
| R3 fill spring lasts its token         | fill `transition-duration` × 0.4                             | "at 1× / 5× … spring to the value…"                                                                  | red (2 failed)  |
| R3 fill spring lasts its token         | fill `transition-duration` × 10                              | "at 1× / 5× … spring to the value…"                                                                  | red (2 failed)  |
| R11 arc spring lasts its token         | arc `transition-duration` × 0.4                              | "at 1× / 5× … spring to the value…"                                                                  | red (2 failed)  |
| R11 arc spring lasts its token         | arc `transition-duration` × 10                               | "at 1× / 5× … spring to the value…"                                                                  | red (2 failed)  |
| R3 the fill passes through the values  | fill `transition-property: none`                             | "at 5× … values between"                                                                             | red             |
| R4 first value placed without motion   | the root renders 0 until a frame after mount, then the value | "the first value is placed without motion"                                                           | red (20 → 15.7) |
| R4 at hydration                        | the same                                                     | hydration spec                                                                                       | red             |
| R6 the sweep runs                      | `animation-name` sweep → none                                | "has no value, and a 40% pill sweeps…"                                                               | red             |
| R6 / R13 the 2s ratio                  | `loop()` 25/3 → 8                                            | sweep and ring tests                                                                                 | red (3 failed)  |
| R17 RTL fill from the right            | `[rtl]` transform removed                                    | "right to left the fill…"                                                                            | red             |
| R17 RTL sweep leftward                 | `[rtl]` sweep removed                                        | "right to left the pill…"                                                                            | red             |
| R8 vertical capsule                    | `trackVertical` not applied                                  | "orientation=\"vertical\"…"                                                                          | red             |
| R8 vertical fill rises                 | `indicatorVertical` not applied                              | "orientation=\"vertical\"…", "a value set from outside…"                                             | red (2 failed)  |
| R9 vertical sweep upward               | `sweepVertical` → none                                       | "standing, the pill sweeps upward…"                                                                  | red             |
| R10 / R11 arc length is the value      | dash offset `100 - p` → `100 - p / 2`                        | ring and spring tests                                                                                | red (3 failed)  |
| R12 empty ring shows no arc            | `arcEmpty` not applied                                       | "on the Spinner's box…"                                                                              | red             |
| R13 the ring breathes                  | `breathe` removed from the animation list                    | "at 1× / 5× the ring travels and breathes…"                                                          | red (2 failed)  |
| R5 reduced: lands at once              | fill `transition-property` without the reduced branch        | "a value change lands at once"                                                                       | red             |
| R7 reduced: rests 30% in               | the reduced `inset-inline-start: 30%` removed                | "an unknown amount rests in the middle…"                                                             | red             |
| R7 reduced: not slid                   | indeterminate `transform: none` removed                      | "an unknown amount rests in the middle…"                                                             | red             |
| R18 forced colors: fill                | forced `Highlight` on the fill removed                       | "in forced colors…"                                                                                  | red             |
| R18 forced colors: track               | the forced outline removed                                   | "in forced colors…"                                                                                  | red             |
| R16 color accent                       | `colorStyles(...)` removed from the root                     | "native attributes…"                                                                                 | red             |
| app `class` / `style` reach the root   | `withStyleX(root, {})`                                       | "native attributes…"                                                                                 | red             |
| R26 a value ends the sweep             | `animation-name` default → sweep                             | "a value ends the sweep…"                                                                            | red             |
| a pending `value` builds the root once | `oncePending` removed                                        | pending-values `progress`                                                                            | green, expected |
| R22 the live node is polite            | `aria-live="polite"` → `"off"`                               | "a static progress has a polite… live node…"                                                         | red             |
| R22 each change is said                | `setSaid(…)` removed                                         | "each value change is announced…", "an unknown amount clears it…"                                    | red (2 failed)  |
| R22 nothing said at mount              | the first run also writes the value text                     | "a static progress has a polite… live node…"                                                         | red             |
| R22 nothing said at mount (guard)      | the `mounted` guard removed                                  | the same                                                                                             | green, expected |
| R22 opt-out `aria-live="off"`          | the `ProgressValue` check → always announce                  | "an unknown amount clears it…"                                                                       | red             |
| R22 only with a `ProgressValue`        | the announcer count check → always                           | "an unknown amount clears it…"                                                                       | red             |
| R22 outside the progressbar            | the live node moved inside the root                          | "a static progress…", "an unknown amount clears it…"                                                 | red (2 failed)  |
| R22 visually hidden                    | status `position: 'absolute'` → `'static'`                   | "a static progress…"                                                                                 | red             |
| R26 lands at once (ring; bar measured) | `PerState` renders one indicator across states               | "a value given 0 / 700 / 1500ms…" (frame `{fill: 60, arc: 0, dash: 100px 100px}`)                    | red (3 failed)  |
| R3 after hydration the fill springs    | fill `transitionProperty: 'none'`                            | hydration spec (Set 80)                                                                              | red             |
| R11 after hydration the arc springs    | arc `transitionProperty: 'none'`                             | hydration spec (Set 80)                                                                              | red             |
| R1 the inline width is out-ranked      | indicator `minWidth` / `maxWidth` `100%` → none              | "a 6px capsule…", "empty, partial and complete…", RTL, 4 value-change tests, reduced "lands at once" | red (8 failed)  |

The `mounted` guard row: at mount no `ProgressValue` has registered yet (the root's effect runs
before its children's), so the count check alone keeps a mount silent; the guard stays so the
silence does not rest on effect order, and the behavioral mutation above (speak at mount) proves
the test.

The last row is the Tabs case of conventions §2: `ProgressLookContext`'s provider sits between
`oncePending` and UI SDK's root and absorbs the pending read, so removing the helper turns no test
red; the helper stays by the rule.

## Commands (implementer)

After the review fixes (head merged with `origin/next` `0b9b47ab`, already up to date), in this
order, each in the foreground (logs in `.scratch/final/`, not committed).

| Command                                                                                                                                                                                                           | Exit | Counts                                                                             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------- |
| `bun run migration:regen`                                                                                                                                                                                         | 0    | ledger 291 files, catalog 78 modules                                               |
| `bun run typecheck`                                                                                                                                                                                               | 0    | 5/5 programs                                                                       |
| `bun run lint`                                                                                                                                                                                                    | 0    | ledger 291 (109 import the old layer), 8 rebuilt, DOM contract clean, no dead code |
| `bun run test:stylex-vars`                                                                                                                                                                                        | 0    | 198 passed                                                                         |
| `bun run skill:check`                                                                                                                                                                                             | 0    | 78 modules                                                                         |
| `bunx playwright test tests/storybook/progress.spec.ts tests/conformance/progress.contract.ts tests/storybook/pending-values/progress.spec.ts --output .scratch/progress-dev`                                     | 0    | 42 passed, 2 skipped (leak checks skip on the dev server)                          |
| `bun run storybook:build`                                                                                                                                                                                         | 0    |                                                                                    |
| `GLAZE_STORYBOOK_STATIC=true bunx playwright test tests/storybook/progress.spec.ts tests/conformance/progress.contract.ts tests/storybook/pending-values/progress.spec.ts tests/storybook/pending-values.spec.ts` | 0    | 46 passed                                                                          |
| `bun run test:ssr`                                                                                                                                                                                                | 0    | 204 passed (3 files)                                                               |
| `bun run test:ssr:hydration`                                                                                                                                                                                      | 0    | 17 passed                                                                          |
| `GLAZE_SWEEP_ONLY='^fluid-progress--' bun run test:diagnostics`                                                                                                                                                   | 0    | 13 stories, 0 findings                                                             |
| call sites: `bunx playwright test tests/foundations-status.spec.ts tests/feedback-regressions.spec.ts tests/storybook/root-provider-navigation.spec.ts`                                                           | 0    | 15 passed                                                                          |
| `node scripts/verify-consumers.mjs`                                                                                                                                                                               | 0    | packed consumer passed (`verification/results/consumers.json` regenerated)         |
| look comparison (script above, production builds, 0 and 700ms)                                                                                                                                                    | 0    | 88 + 44 rows, max Δ 0px                                                            |

## Gaps

1. **Upstream defect, drafted:** UI SDK's Progress (and Meter) server HTML has no
   `aria-labelledby` on the root, so a server-rendered progress bar is unnamed until hydration
   (reproduced on raw `@ui-sdk/solid/progress` and `/meter` with `renderToString`, 2026-11-14).
   Draft: [upstream/progress-server-label.issue.md](../upstream/progress-server-label.issue.md),
   not filed. The hydration spec asserts its absence, so it fails once upstream fixes it. No
   local stand-in. For decisions.md, "Upstream defects (drafted)".
2. **Loop tokens** (for the dispatcher, not built): the indeterminate loops, FF's spinner 2s and
   4s, are written `calc(motion.slowDuration * 25 / 3)` and `* 50 / 3` (240ms → 2000 and 4000ms
   exactly), and the Spinner (`src/styles/spinner.stylex.ts`) still writes the same 2s / 4s as
   literals. Both should become loop tokens of the generated motion group together, in one
   change.
3. **Pitfall: UI SDK writes inline geometry on parts that a Glaze design repositions.** While a
   value is set, the progress indicator carries inline `inset-inline-start: 0` and
   `width: <value>%`. A design that does not size the fill by width (FF's slid, full-size pill)
   must out-rank the inline width without `!important`: here `min-width` / `max-width: 100%`,
   which win over `width`. Meter's indicator is documented the same way. **Fragile against
   upstream**: if UI SDK writes other inline geometry (`max-width`, `inline-size`, an inset or a
   transform) the override loses; then "the bar › a 6px capsule whose full-width fill is slid in
   by the value" and "empty, partial and complete fill 0, 40 and 100%" in
   `tests/storybook/progress.spec.ts` go red (proved by removing the override: 8 tests red,
   Mutations). If UI SDK drops the inline `width`, the look holds and
   `tests/storybook/pending-values/progress.spec.ts` (asserts `width: N%` in the style) goes red.
4. **Pitfall: an SVG dash cannot read a UI SDK percentage variable.** `--progress-value` is a
   percentage; in `stroke-dashoffset` a percentage is of the viewport's normalized diagonal, not
   of the path, and CSS cannot divide it to a number without typed arithmetic. A ring reads the
   part's state (`percent`) through a dynamic StyleX style instead. The same will hold for any
   circular Meter or Slider.
5. **Pitfall: a StyleX conditional `null` does not unset the default.** `transform: { default:
   x, ':is([data-indeterminate])': null }` keeps `x` in that state; write the state's value
   (`'none'`). The running sweep animation hid it except under reduced motion, where the resting
   pill kept the fill's slide; only the look comparison against `origin/next` showed it.
6. **Test helper the next component may want:** the box-comparison script against `origin/next`'s
   production build (verbatim under Look acceptance; part selectors per component, all
   animations paused at a given time, both builds served in process). Every port with a look
   acceptance needs one; a shared harness tool with per-component selector maps is a separate
   task.
7. **Shared aggregates touched:** my blocks in `stories/fluid/root-provider-navigation-cases.tsx`
   and `tests/storybook/root-provider-navigation.spec.ts` (removed), and one long line of
   `scripts/verify-consumers.mjs` (the packed fixture also holds Pagination: a parallel
   Pagination PR will conflict on that line; keep both sides).
8. **Not a defect:** UI SDK's docs say the visible value is "hidden from screen readers";
   `ProgressValue` carries no `aria-hidden`, and Playwright's ARIA snapshot lists its text inside
   the progressbar. A `progressbar`'s children are presentational in WAI-ARIA, which is what the
   docs rely on; no draft, and the contract does not assert a snapshot.
9. **A styled Meter is a gap component** (for the dispatcher, not built): UI SDK's
   `@ui-sdk/solid/meter` ("storage used, a battery level or an account quota") has no Glaze
   styled counterpart. The studio's `Meter` wrapper (`examples/studio/src/settings-pages.tsx`,
   `function Meter`) has three uses, Members, Storage and Projects, all "used of limit" capacity
   readings: meters, not progress. They stay on `Progress` until a styled Meter exists (same
   anatomy; the bar's styles carry over). The real progress uses are the studio's project
   progress (`pages/home.tsx`), the upload queue pattern and the color foundations demo.
10. **The pending-values procedure claims `role="status"`**: `tests/storybook/pending-values.ts`
    asserts no `status` role in a case once it resolves (its `Loading` fallback is a
    `<p role="status">`). A component that renders a status role of its own (a polite progress
    with `role="status"`) fails it; Progress uses a plain `aria-live` region instead. The
    procedure could scope its check to the fallback (e.g. by its text).
