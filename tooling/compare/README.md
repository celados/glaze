# Before/after comparison engine

Finds large visual and interaction regressions between two builds of the same
pages, so manual review only looks at what it flags. Small visual differences
are expected; broken menus, lost motion, and misplaced or clipped popups are
not.

It is not Storybook-specific: a page is any URL path. For two Storybook builds
it lists and pairs the stories itself.

## CLI

```sh
bun run compare -- --before <url|dir> --after <url|dir> [options]
```

`--before` and `--after` take a base URL or a built directory; a directory is
served statically on a free port for the run.

| option                               | meaning                                                                             |
| ------------------------------------ | ----------------------------------------------------------------------------------- |
| `--pages /a,/b`                      | paths to compare (relative to each base); `/old\|/new` pairs two different paths    |
| `--config file.mjs`                  | an app config (below); CLI flags override it                                        |
| `--filter <regex>`                   | keep pages whose key matches                                                        |
| `--limit <n>`                        | first n pages                                                                       |
| `--viewports desktop,phone,1440x900` | default `desktop` (1280×800); `phone` is 390×844 with touch                         |
| `--locale de-DE`                     | browser locale and `Accept-Language`, the same on both sides                        |
| `--nested <n>`                       | items per popup that open a popup themselves, run one level deep (default 3; 0 off) |
| `--concurrency <n>`                  | pages in parallel (default 4; each page opens two contexts)                         |
| `--run <name>` / `--out <dir>`       | output goes to `.scratch/compare/<run>/`                                            |

Without `--pages` or config pages: when the before base serves a Storybook
`index.json`, both indexes are listed and stories pair by id, then (renamed
stories) by review case, `parameters.fluid.case` + `.mode` read from the
preview's story store, when a case leaves exactly one story on each side.
Otherwise only `/` is compared.

Glaze's Storybook against a 0.33 build:

```sh
git worktree add .agents/worktrees/compare-before 48e53b51 --detach
(cd .agents/worktrees/compare-before && node scripts/worktree-setup.mjs && bunx storybook build -o ../../../.scratch/compare/sb-before)
bunx storybook build -o .scratch/compare/sb-after
bun run compare -- --before .scratch/compare/sb-before --after .scratch/compare/sb-after --run beta
```

## App config

```js
// compare.config.mjs
export default {
	before: 'http://127.0.0.1:3000', // the baseline server
	after: 'http://127.0.0.1:3001', // the migrated server
	// Routes, or a function returning them: ({ before, after }) => [...]
	pages: ['/', '/boards', '/boards/demo', '/settings'],
	// Runs once per side in its own context; its storage state (cookies,
	// localStorage), after `ready` below, seeds every page context of that side.
	async login({ page, side, base }) {
		await page.goto(`${base}/login`)
		await page.getByLabel('Email').fill('demo@example.com')
		await page.getByLabel('Password').fill('demo')
		await page.getByRole('button', { name: 'Sign in' }).click()
		await page.waitForURL(`${base}/boards`)
	},
	// Optional: runs once per side right after login, in the same context
	// (dismiss a tour, seed data, pick a workspace).
	async ready({ page, side, base }) {
		await page.getByRole('button', { name: 'Skip tour' }).click()
	},
	// Optional: runs after every page load (and reload), on each side.
	async pageReady(page, { side }) {
		await page.locator('main').waitFor()
	},
	// States only a script reaches. Each flow runs from a fresh context on
	// each side; its end state is compared like a page (screenshot,
	// invariants, popups, hover, tabs). A reload re-runs the steps.
	flows: [
		{
			name: 'export after a finished job',
			async steps(page, { side, base }) {
				await page.goto(`${base}/boards/demo`)
				await page.getByRole('button', { name: 'Run job' }).click()
				await page.getByText('Job finished').waitFor()
				await page.getByRole('button', { name: 'Export' }).click()
			},
		},
	],
	locale: 'de-DE', // browser locale and Accept-Language, both sides
	viewports: [
		{ name: 'desktop', width: 1280, height: 800 },
		{ name: 'phone', width: 390, height: 844, mobile: true },
	],
	// Optional: each side's server log. The run reads what was appended while
	// it ran and reports warning lines (default /warn|error|exception|fatal/i)
	// the after side printed that the before side did not. Per run, not per
	// page: pages run in parallel.
	serverLogs: {
		before: '/tmp/baseline-server.log',
		after: '/tmp/migrated-server.log',
		pattern: /\b(warn(ing)?|error)\b/i,
	},
	nested: 3, // items per popup run one level deep
	caps: { popups: 6, tabs: 2, hoverLists: 2 }, // targets per page
	openMs: 400, // motion window after open, close, hover, tab
	thresholds: {
		pixelMajor: 0.3,
		pixelMinor: 0.03,
		offsetMajor: 48,
		offsetMinor: 12,
	},
}
```

```sh
bun run compare -- --config compare.config.mjs --run delta-1
```

## What a run does

For each page and viewport, on both sides, in a fresh context:

1. Load, wait for network idle, fonts, finite entrance animations and two
   frames; screenshot. Nothing is frozen: motion is measured, not hidden.
2. Check invariants (after side): `var(--x)` without fallback that resolves to
   nothing on a rendered element (variables a theme sets to `initial` on
   purpose excepted); a literal `classname` attribute; new console errors,
   page errors, Solid diagnostics, and failed requests (status ≥ 400, by
   method and path); and horizontal overflow: the document wider than the
   configured viewport, on load or after any interaction, with the widest
   element past the edge and any fixed element pushed off screen (on a phone
   the browser widens its layout viewport to fit, so a bottom bar can land
   below the screen).
3. Discover targets (capped): popup triggers (`aria-haspopup`,
   `aria-expanded`, `aria-controls`, `role=combobox`; nav triggers are hovered
   first), tab lists, and hover lists (listbox, menu, tablist, nav, lists of
   rows). Targets pair across sides by kind + role + accessible name, then by
   order within a kind.
4. Run each pair on both sides in step:
   - popup: click (hover for nav, ArrowDown for a combobox), find the popup
     (aria-controls, a new role=dialog/menu/listbox/tooltip, or a new portal),
     record its rect, side and offset from its anchor, viewport containment,
     overflow, a screenshot, and the animations of the 400 ms after opening
     (`document.getAnimations()` plus per-frame `opacity`/`transform`/rect
     samples). Then Escape (a disclosure: click again) and the same for exit.
     Placement compares the gap on the side facing the anchor and the edge
     the popup aligns to, so a popup growing away from its anchor is not a
     move. Overflow ignores visually hidden (sr-only) text.
   - nested: when the open popup holds items that open a popup themselves
     (`aria-haspopup`: a submenu, an item that opens a dialog), each is run
     the same way, one level deep, its parent reopened first. Nested popups
     pair by role + name, then order.
   - rows inside the popup (options, menu items): hover two; does one
     highlight slide between them?
   - hover list: hover two rows; did a surface change (background, shadow,
     opacity, transform, position) and did it change through frames?
   - tabs: select the next tab; did the list change and animate?
5. Pixel-diff the page screenshots (pixelmatch); the ratio is relative to the
   union of both content boxes.

## Reading the report

`.scratch/compare/<run>/report.html` (self-contained for major findings;
minor images are linked from `shots/`), `report.json`, and `raw.json` (every
measurement).

Findings are sorted by severity, then size. **Major**: popup no longer opens,
misplaced (at the origin, far from its trigger, side changed, moved by more
than 48 px against its anchor, off screen), newly clipped, open/tab/hover
animation lost, exit animation lost (only when both sides' popups really
closed), hover highlight lost or no longer sliding, the page scrolling
sideways, an invariant broken, a new server error, or more than 30% of the
content area differs (unless the page's text changed: then minor). **Minor**:
a smaller pixel or offset difference, an interaction that failed only after,
an invariant that already failed before, a new server warning. A motion,
hover or popup major that does not recur when its page is run alone is
downgraded to minor.

Each card shows before and after (the popup's open state for popup findings,
tick "diff" to overlay the pixel diff) and, under "numbers", the measurements
of both sides. The last section lists pages and targets that found no partner.

A finding is a lead, not a verdict: open both images, then classify it as a
regression, an accepted model difference, or engine noise (and tune the engine
or a threshold for noise).
