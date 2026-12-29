---
type: Playbook
title: Storybook
status: active # active | superseded
description: >
  Glaze's Storybook, the only component browser (the Explorer was retired):
  how to run it, how stories and e2e are organized, and how CI publishes it under
  ui.celados.com/storybook/.
when: >
  Before adding or reviewing a story or an e2e spec, changing .storybook/, or
  touching the site deploy.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-18T14:00:00+08:00 }
---

# Run

```sh
bun run storybook         # serves http://127.0.0.1:6010 (interactive; e2e uses `bun run sb:ensure`, see E2E)
bun run storybook:build   # static output in storybook-static/ (ignored)
```

To show Storybook to a person, use the worktree's `sb:ensure` server and hand over
`http://127.0.0.1:<port>/?path=/story/<story-id>` (the port `sb:ensure` prints). It serves the manager
UI as well as `iframe.html`, so the link works; `bun run storybook` (6010) is the same thing for the
main checkout, run in a terminal.

Storybook's dev server is the only process; Ctrl-C stops it. `bun run build` is `storybook:build`: the static
Storybook is the production build, and its Vite config fails the build unless the
bundle has exactly one Solid runtime and no React (`tooling/verify-graph.ts`).

Live: https://ui.celados.com/storybook/, inside the documentation site, redeployed nightly when
`main` changed what it renders, or on dispatch ([Publishing](#publishing)).

# Layout

| Path                                                          | Role                                                                                                                                                                                            |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.storybook/main.ts`                                          | Stories glob, `public/` (favicon) as the static dir, `storybook-solidjs-vite` with docgen off                                                                                                   |
| `.storybook/vite.config.ts`                                   | Storybook's Vite config: StyleX's plugin with `layers`, Solid client mode, the single-runtime graph check                                                                                       |
| `.storybook/preview.tsx`                                      | `@celados/glaze/reset.css` and the Inter font (`@fontsource-variable/inter/opsz.css`, a devDependency; Glaze ships no font), toolbar globals, the decorator that themes `<html>`, native inputs |
| `.storybook/custom-theme.stylex.ts`                           | The `preset: custom` app theme (#29)                                                                                                                                                            |
| `.storybook/wrangler.jsonc`                                   | Serves the built `storybook-static/` locally for the static-build e2e; never deployed (ui.celados.com is the site, Storybook under `/storybook/`)                                               |
| `stories/fluid/*.stories.tsx`                                 | One file per ported FF component, title `Fluid/<Component>`, one named export per review state                                                                                                  |
| `stories/fluid/fluid-story.tsx`                               | `fluidStory(case, mode)`: renders `FluidStage` from `stories/previews/fluid-fixture.tsx`                                                                                                        |
| `stories/fluid/review-stage.tsx`                              | `reviewStory(render, { case, mode, args, argTypes })`: renders a component directly on the fixture's stage geometry                                                                             |
| `stories/components/`                                         | Library modules outside FF's catalog (`Components/Aspect Ratio`, `Components/Fluid Hover`), one export per state                                                                                |
| `stories/patterns/`                                           | `Patterns/{Blocks,Screens,Effects,Agents}/*`: the stories of the copy-in [patterns](#patterns); the source is `patterns/`                                                                       |
| `stories/foundations/`                                        | `Foundations/*`: the theming contract on a page (an app's tokens over the `system` bundles), not one component                                                                                  |
| `stories/previews/`                                           | The preview modules those stories render (formerly the Explorer's), the fluid fixtures, and `previewStory`                                                                                      |
| `stories/probes/`                                             | `Probes/*`: harnesses that e2e specs drive (motion attachment, action swap, todo motion), not review states                                                                                     |
| `tests/*.spec.ts`, `tests/storybook/`, `playwright.config.ts` | Semantic e2e on story iframes ([E2E](#e2e))                                                                                                                                                     |

Stories reuse the fixture scenarios (`verification/fluid/fixture-data*.ts`) through
`FluidStage`; they do not keep a second copy. A new review state is a new `mode` in the
fixture plus one `export const X = fluidStory(...)` line, which gives it a
stable URL (`?path=/story/fluid-button--loading`).

Stories named after the sections of FF's docs page (`Playground`, `Basic`, `With Icons`, …, in the page's
order) are **the examples of FF's docs page**, not simplified scenes:
the Glaze story (`reviewStory(…, { case: 'docs-<slug>' })`) rebuilds the page's playground
`preview` or the section's demo, and the copy, lists and fixed frame size live in
`verification/fluid/docs-data/<slug>.ts`. FF is the design baseline, not a verification
target: nothing renders the page next to the story. The smaller fixture scenes (`fluidStory`)
stay as `Fixture*` states where a semantic spec drives them. Glaze stories use a `data:`
portrait where FF's examples use a root-relative image.

A `Playground` story whose FF page has a configurable playground takes its configuration as
Storybook **args** (`reviewStory(render, { args, argTypes, case })`): the Controls panel
(opened automatically on `Playground` stories, `.storybook/manager.ts`) switches them. The
other sections of an FF page are their own stories (`docs-<slug>-<section>`).

New components render on `ReviewStage` and their e2e addresses `iframe.html?id=<story>`.

Non-Fluid stories use `previewStory(render, { flags, placement })`
(`stories/previews/preview-story.tsx`): the preview renders centered on a padded page.
`flags: ['controls']` turns on a preview's diagnostic controls (state
readouts, reset, disable); those states are their own `Controls` exports.

Upstream: [Component Story Format](https://storybook.js.org/docs/api/csf),
[Solid renderer](https://github.com/solidjs-community/storybook).

# Patterns

`patterns/` holds the copy-in source ([library and patterns](architecture.md#library-and-patterns)):
`blocks/` (data table, sign-up form, wallet card, …), `screens/` (not found), `effects/`
(expressive controls and motion effects) and `agents/` (the chat and agent kit). They are not
package exports: an app copies a folder and adapts it.

- `patterns/<category>/<name>/` is one pattern: `index.tsx`, plus its own `styles.ts`,
  `motion.ts`, `utils.ts` (and demo data) where it has them; other modules keep their name
  (`<name>.motion.ts`, `<name>.ts`). `patterns/shared/` holds the helpers several patterns
  use. The story is `stories/patterns/<category>/<name>.stories.tsx`: demo wiring and one export
  per state, titled `Patterns/<Category>/<Name>`.
- A pattern imports Glaze through public modules only (`@celados/glaze/<module>`,
  `@celados/glaze/tokens.stylex`, `@celados/glaze/motion/<attachment>`), never `src/`;
  `bunx vp run lint` enforces it. Other patterns and `shared/` are relative imports.
- Behavior specs for patterns live in `tests/` and `tests/storybook/` and drive their stories
  like any other.
- A pattern that a library component needs is not a pattern: it belongs in the library.

# Toolbar

The paintbrush button (**Make them yours**, a manager `TOOL` in `.storybook/manager.ts`) opens
one panel that sets the theme globals. The globals keep their `globalTypes` (without a
toolbar) so URLs still parse.

| Global   | Values                                   | Effect                                                                    |
| -------- | ---------------------------------------- | ------------------------------------------------------------------------- |
| `theme`  | system, light, dark                      | `themes.light/dark` on `<html>`; `system` follows the viewer's scheme     |
| `shape`  | none, small, rounded, large, pill, sharp | `shapes` / `shapeThemes` (Radius row)                                     |
| `size`   | default, compact                         | `sizeThemes`                                                              |
| `brand`  | the ids of `brands` (catalog)            | Swatches (step 9)                                                         |
| `gray`   | the ids of `grays`                       | Swatches; the mode bundle `grays.<id>.<mode>` in place of `themes.<mode>` |
| `preset` | stock, custom                            | The #29 custom app theme on non-Fluid stories                             |

**Copy theme** at the bottom of the panel copies the app-side root theme for the current
choices (`stylex.props(...themes.<mode>, ...<brand>.<mode>, ...shapes.<radius>, …)`, with
`<gray>.<mode>` for a gray), importing each chosen theme's own module
(`@celados/glaze/tokens/brands/<id>.stylex`, `.../grays/<id>.stylex`) so the app pays only
for those. The decorator itself reads `brands`/`grays` from `src/styles/theme-catalog.ts`. Swatch colors come from `.storybook/brand-swatches.ts`, generated with the scales
(`bun scripts/generate-scales.mjs`).

Themes go on `<html>` as in an app, so portaled popups inherit them. The decorator
remounts the story on every toolbar change: some components measure themed geometry
once, and a fresh mount is what a page loaded with that theme shows.

# E2E

`bun run test` runs every spec in `tests/` (the hydration and diagnostics suites have their own configs)
against Storybook: `playwright.config.ts` uses the `storybook dev` server of this worktree
on `GLAZE_STORYBOOK_PORT` (default: a port derived from the worktree, `scripts/worktree.mjs`, so
parallel worktrees never share a server; 6010 is the interactive one). Locally the server comes from
the Playwright global setup, which is `sb:ensure`: a running server is **reused only when its
`/__glaze-sb.json` names this worktree** (path, mode, launch nonce; served by
`.storybook/vite.config.ts`), otherwise one is started, and when the port is held by another worktree's
(or any foreign) server the run fails naming the owner's path (two worktrees hash to the same port
about 1 in 1000: set `GLAZE_STORYBOOK_PORT` to a free port in one of them). A run therefore never tests
another worktree's code. The server stays up between runs (a cold Vite start per command is what
this avoids); CI starts its own through `webServer` and never reuses one:

```sh
bun run sb:ensure   # reuse the running server, else start it in the background and wait until ready
bun run sb:status   # up/down, the owner's worktree and pid; exit 1 when down or not this worktree's
bun run sb:stop     # stop the server sb:ensure recorded (.scratch/sb/state.json), by pid, never by name
bun run sb:shot <story...> [--both]   # screenshots to .scratch/sb/shots, light (and dark); see stories/AGENTS.md
```

`sb:ensure` and `sb:stop` share one lifecycle lock (holder pid + start time, so a dead holder is
reclaimed and a live one never is), so they are idempotent and safe to call from parallel shells; the server log is
`.scratch/sb/storybook.log`. Spec, story and source edits reach the running server by HMR: a
restart is never needed to see them, and `pkill` is never the answer (the server stops with
`sb:stop`; a stuck one is `sb:stop` and `sb:ensure`). `.storybook/vite.config.ts` warms the preview
and every story at start, so the first run after `sb:ensure` is not cold. Stop it when the task
ends. The same server serves `test:diagnostics`. With
`GLAZE_STORYBOOK_STATIC=true` the config serves the built `storybook-static/` (its own port slot,
never a dev server) through
`.storybook/wrangler.jsonc` (what CI does), or with `GLAZE_REMOTE=true
GLAZE_STORYBOOK_URL=…` targets a running server. Re-run tips (Playwright 1.65): `--last-failed` re-runs only the previous run's failures,
`--max-failures=1` stops at the first failure, `--reporter=failures` (the local default) prints only
failures and retries then a summary, `--shuffle <seed>` surfaces order dependence, and
`bunx --bun playwright test` runs the runner on Bun (a little faster to start, no watch mode).
A command that can pass 10 minutes (`--repeat-each`, a whole suite) goes to the background and
reports into a file, not a foreground call with a timeout. `bun run test:storybook` runs only
`tests/storybook/`. `bun run test:affected` runs what your branch can affect
([Affected e2e](#affected-e2e)).

The suite runs on one worker: motion and focus specs measure frames, and a second browser
on the same machine steals them. `fullyParallel` only lets `--shard` cut between the tests
of one file.

## Browser

Every browser check (the Playwright configs and the `scripts/verify-*` consumers) runs
Playwright's Chrome for Testing with `channel: 'chromium'`, headless or headed (`--headed`,
`--ui`). `bun run worktree:setup` installs it (`bunx playwright install --no-shell chromium`,
a no-op once cached in `ms-playwright`, shared by every checkout of the same Playwright
version). Two other browsers are wrong for this suite:

- The system Chrome (`channel: 'chrome'`): a headless branded Chrome shares its bundle id,
  so macOS hands it the Dock launch and the user's Chrome opens no window while a suite runs.
- Playwright's default `chrome-headless-shell`: the old headless implementation rejects
  `navigator.clipboard.writeText` and has no pointer lock, so the copy buttons and the
  NumberInput scrub fail there and pass in Chrome.

Helpers in `tests/storybook/story.ts`:

- `storyUrl(id, globals, args)` / `openStory(page, id, globals)`: the story alone,
  `globals=theme:dark;brand:blue;…`, `args=unmount:!true`.
- `fluidStoryUrl('case=fluid-x&mode=y&theme=…&shape=…&size=…&unmount')`: the shared Fluid
  semantics in `verification/fluid/semantics*.ts` keep their fixture-query form; this
  resolves it to the `fluidStory(case, mode)` export.
- `switchStory(page, id)`: renders another story in place, which disposes the current
  one (unmount cleanup checks).
- `settle(target)` / `settleAll(page)`: waits until finite document-timeline CSS transitions
  and WAAPI animations on `target` (including `::before`/`::after` and subtree) finish and
  layout/inline styles stay unchanged across two animation frames (covering JS-driven springs).
  Always call `settle(target)` before capturing a computed style or box into a variable for a
  later comparison (enforced by `glaze-repo/no-unsettled-style-capture`).

Storybook's preview iframe also holds hidden docs markup (`.sb-preparing-docs`, with
tables), so CSS selectors in specs are scoped to the story's region. Its core loaders
call `userEvent.setup()` per story, which wraps `value`/`select()` on focused inputs;
the preview opts every input out of that (`keepNativeInputs` in `.storybook/preview.tsx`),
so inputs behave as in an app.

# CI

`.github/workflows/ci.yml` is the full verification of one commit. It does not run on pushes
or pull requests: [Release](publishing.md#release-entry-points) calls it for the tagged commit
before publishing, and `gh workflow run ci.yml --ref <branch>` runs it on demand. Day to day,
the checks run where the change is made: the commit hooks, `bunx vp run check`, and
`bun run test:affected` for the e2e a branch can affect ([Affected e2e](#affected-e2e)).

Every job runs everything, in parallel, each on its own `celados-linux` pod, in Playwright's
Chrome for Testing (`.github/actions/playwright-browser`):

| Job               | Runs                                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `check`           | `bunx vp run check`, `test:ssr`, the Storybook and site builds, `site-check` on the built site, `test:ssr:hydration`, and packed consumers |
| `solid (i)`       | `playwright test` on the built Storybook (`GLAZE_STORYBOOK_STATIC=true`), 3 shards                                                         |
| `diagnostics (i)` | `bun run test:diagnostics` (the Solid diagnostics sweep on Storybook dev), 2 shards                                                        |

CI packs a tarball and runs `verify:consumers` and `verify:start-consumer` against it. Release
repeats these checks on the exact tarball it publishes. Each Solid shard (one worker, `--shard i/n`) builds Storybook
itself (~12 s). Each job writes its own summary (`scripts/e2e-summary.mjs`, failed and flaky
tests). CI uploads no GitHub artifacts; a report that must outlive a run goes to R2.

The runner pool is shared by the organization and capped by the host's memory,
so a job earns its pod only by taking time off the critical path (the diagnostics shards, ~8 min):
styled hydration runs inside `check`, and no job builds for others.
`.github/actions/setup` takes Node and Bun (`packageManager`'s version) from the pool's shared
tool cache and installs from its host-wide Bun cache; the browser action keeps Chrome for
Testing in the same tool cache (`PLAYWRIGHT_BROWSERS_PATH`, GC off), so a Playwright
version downloads once for the pool. Off the pool both fall back to the Actions cache.

Deploying the site (Storybook under `/storybook/`) is `site.yml`, nightly
([Publishing](#publishing)).

## Affected e2e

`scripts/affected-e2e.mjs` maps the files changed since `merge-base(origin/main, HEAD)`
(plus uncommitted and untracked files locally) to the specs that can observe them:

- **Solid, per spec.** A spec opens stories by id (`fluid-menu--default`, or a helper built
  on the `fluid-menu--` prefix) or by fluid case (`case=fluid-menu`, `fluidStoryUrl`). The
  prefixes and cases in the spec's own code (the spec and the `tests/`/`verification/`
  modules it imports) name its stories files; the spec is affected when a changed file is in
  the import closure of the spec or of one of those stories files.
- **Styled hydration and the diagnostics sweep, all or nothing.** The hydration suite is small; the [Solid diagnostics sweep](contributing.md#solid-diagnostics-sweep) loads every
  story and checks animation lifetime. Changes to components, style functions, CSS, patterns, stories or the sweep select it.
- **The packed Solid start consumer, all or nothing, by path** (`CONSUMER` in the script):
  everything under `src`, the fixture `verification/start`, its scripts, `package.json`, `bun.lock` and the workflows. It
  packs, installs and builds the package, so an import edge says nothing about it.
- **Shared layers select everything** (`FULL` in the script): `src/motion/`, `src/styles/` (tokens, themes), `src/tokens.ts`,
  `reset.css`, `.storybook/`, e2e helpers in `tests/` (anything that is not a spec),
  Playwright and Vite configs, `package.json`, `bun.lock`, `patches/`, the script itself,
  `ci.yml` and the CI actions. They reach nearly every story, and themes and motion act through CSS and
  timing that an import edge does not show.

A change no spec can reach (docs, a component with no story) selects nothing.
`bun scripts/affected-e2e.mjs` prints the selection, `--json` as data, `<files…>` for given
files, `--full` for everything. A new spec is selected as soon as it opens a story by id or
case; a spec whose stories cannot be read from its code would never be selected, so keep
story ids literal or built from a literal `<title>--` prefix.

## Flaky tests

CI retries a failed test once (`tooling/playwright-ci.ts`, every Playwright config). A test
that fails and then passes is **flaky**: it does not fail the run, and the job summary
(`scripts/e2e-summary.mjs`) lists it. Tests tagged `@flaky` in their title are known timing
cases (each with a comment naming the race); a flaky test without the tag is new and needs
an issue. A known one stays tagged until its assertion is made deterministic (wait for the
state the animation ends in, not for a frame); then remove the tag. Local runs never
retry.

## Testing against Glaze

For an app's own Playwright suites (locators and waits that hold today; the reasons are in
Ark/Zag, not in Glaze's motion):

- **Switch is UI SDK's `<button role="switch">`** (the track), inside the `<label>` row when
  it has a `label`. Click it, press Space on it, or click the label text; assert with
  `expect(sw).toHaveAttribute('aria-checked', 'true')` or `toBeChecked()`. Its form input is
  a separate, `aria-hidden` `input[data-slot="switch-input"]`: never target it.
- **Checkbox is a visually hidden `<input>` inside the `<label>` that is the whole row.** The
  1px input is never the hit target, so `getByRole('checkbox').click()` waits for the input
  to "receive events" and the label intercepts them until timeout. Toggle with the keyboard
  (`await box.focus(); await box.press('Space')`) or click the label text. Assert with
  `expect(box).toBeChecked()`, which reads the input.
- **Menu, Popover, Select and Combobox popups start `pointer-events: none`**: Zag's popper
  styles the positioner that way until floating-ui has computed a placement (`data-placement`
  appears on the content), and a dismissable layer sets it while another layer blocks it. It is a
  positioning gate, not the enter spring, and Playwright's own `click()` already retries until
  the target receives events, so use `await menuitem.click()` with no fixed `waitForTimeout`.
  To wait explicitly: `await expect(page.locator('[data-scope="menu"][data-part="content"][data-placement]')).toBeVisible()`.
- Rows animate (opacity, a 4px slide); Playwright's stability check waits for them to stop
  moving, so no extra wait is needed after the popup is visible.

# Publishing

Storybook is published inside the documentation site: `.github/workflows/site.yml` builds
both, copies `storybook-static/` under the site's `/storybook/` and deploys one Worker to
https://ui.celados.com ([site](site.md#deploy)). Storybook's old root URLs (`/?path=…`,
`/iframe.html?…`, `/index.json`) redirect there. Nightly (03:23 Shanghai) it deploys only
when something either renders changed since its last deploy (`scripts/site-changed.mjs`); a
dispatch always deploys. CI's `check` builds both. After the deploy, `scripts/verify-storybook-site.mjs` checks
`/storybook` (`index.json`, one story alone, the showcase) and `scripts/site-check.ts` every
site page. Credentials, dry runs and rollback: [publishing](publishing.md).

The Explorer (Solid start + SSR app in `explorer/`) was retired;
its previews live on as `stories/previews/`. The documentation site (`site/`) is not a
browsing surface for states: it documents components for app developers, and Storybook stays
where every state is reviewed and tested.
