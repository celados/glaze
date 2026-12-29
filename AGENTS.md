# Glaze agent guide

In a new worktree (under `.agents/worktrees/<name>`, where `.agents` is a symlink to `.claude`), run `bun run worktree:setup` before anything else: it clears derived caches and installs dependencies ([scripts/worktree-setup.mjs](scripts/worktree-setup.mjs)).

## The principle on `next`

Glaze's behavior layer is UI SDK (`@ui-sdk/core`, `@ui-sdk/solid`). **Glaze adopts UI SDK's
model; nothing is written to match the Ark/Zag build.** What carries over from the old era is
experience: the visual design (tokens, style functions, Fluid Functionalism), motion values,
accessibility lessons and the scenarios tests cover. What does not carry over is mechanism and
appearance-by-comparison: part names, prop shapes, presence, positioners, state attributes, and
any check that the new build looks, measures or times like the old one.

- The Ark/Zag remains are deleted; the scenarios their components covered are listed in
  [inheritance](docs/ui-sdk-migration/inheritance.md).
- When UI SDK's way and the old way differ, UI SDK's documented way is the answer.
- Glaze declares official `@ui-sdk/core` and `@ui-sdk/solid` as `peerDependencies` (and installs them in `devDependencies` for development and testing), just like `solid-js` and `@solidjs/web`. Styled components import directly from `@ui-sdk/solid/<name>`; `src/primitives/` holds only Glaze's own primitives (`icon`, `control-frame`, `lightbox`, `chart`, `markdown`, `markdown-html`). Report upstream UI SDK issues directly to `vercel-labs/ui` and track minor ones in [the backlog](docs/ui-sdk-migration/backlog.md).
- Stories and tests change to fit the new layer. "Storybook is restored" means every state has a
  story that renders; "tests pass" means behavior tests and UI SDK's contract, not parity.
- Status (2026-12-29): on official UI SDK `0.1.0-beta.26` (`peerDependencies`, repack retired) and Solid `2.0.6`, FF pinned at 8902526, every component rebuilt on the four public layers, the docs
  describe the new surface, and the downstream migration is planned
  ([downstream migration](docs/ui-sdk-migration/downstream-migration.md): a codemod, then the
  type checker). New work is batched by kind, locally, with one review per pattern; no pull
  request, CI wait or review round per component. Upstreams (UI SDK, Solid, FF) are taken by one runbook through a release
  ([upstream sync](docs/ui-sdk-migration/upgrade.md)), on the owner's call, starting from the open
  `Upstream sync:` guide issues (label `upstream-sync`).

## Read before working

UI SDK ships its own agent material with the installed version. It is the API reference; the
docs and the `.d.ts` types are the API, never `dist/*.js`.

- `node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md` and its `references/` (build an interface,
  create a component, testing, patterns, styles).
- `node_modules/@ui-sdk/solid/docs/llms.txt`: the index of component pages
  (`docs/components/<name>.md`) and guides (`forms`, `popups`, `lists-and-menus`,
  `styling-and-animation`, `server-rendering`, `state-and-events`, `controllers`,
  `parts-and-composition`, `rendering`, `custom-parts`).

Glaze's own, in this order:

- [Next round](docs/ui-sdk-migration/next-round.md): what is settled (the four public layers,
  no Slot, style functions, motion) and the tasks in order. Start here.
- [Primitives](docs/primitives.md): the unstyled layer.
- [Conventions](docs/ui-sdk-migration/conventions.md): how a styled component is built on a
  primitive. [Decisions](docs/ui-sdk-migration/decisions.md) are settled, never re-raised;
  [pitfalls](docs/ui-sdk-migration/pitfalls.md) are traps already paid for.
- [Review router](docs/review-router.md): `bun run review:plan` prints what a change's author
  and reviewer must read. Every review starts there.
- [docs index](docs/README.md): spikes, conclusions, upstream drafts, history.
- [Architecture](docs/architecture.md) before changing layer boundaries,
  [provenance](docs/provenance.md) before modifying a source-derived component,
  [maintenance checks](docs/contributing.md) for verification requirements.

A dispatcher hands a subagent the answers (the API shape, the file to copy, the commands, the
known traps) in one brief, not this list as homework.

## Layers

Tokens, StyleX style functions (`src/styles`), motion (`src/motion`), primitives
(`src/primitives`), styled components (`src/components`), then patterns.

Glaze is a library (`src/`, published) plus patterns (`patterns/`, copy-in source, never
published): [library and patterns](docs/architecture.md#library-and-patterns). Only atomic
components and the layers they are built from go in the library; compositions, screens and
expressive one-offs are patterns. `src/` never imports `patterns/`; a pattern imports the
library only through `@celados/glaze/*` (`scripts/lint-patterns-boundary.mjs`).

- **Primitives** (`src/primitives/<name>.ts`, `@celados/glaze/primitives/<name>`) re-export UI
  SDK and hold Glaze's own primitives. They are the only files in `src/` that import `@ui-sdk/*`
  (`scripts/lint-sdk-boundary.mjs`) and carry no StyleX, styles or motion.
- **Styled components** compose a primitive with style functions and motion. Anatomy and part
  names are UI SDK's page for that component. Props are the primitive's, verbatim, with Glaze's
  data and style props on top; the SDK props gate (`scripts/generate-sdk-props-check.mjs`, map
  files in `docs/ui-sdk-migration/map/`) enforces it in `bunx vp run typecheck`.
- **Motion**: what CSS can express is CSS on `data-starting-style` / `data-ending-style`;
  JavaScript motion is for what CSS cannot do and never owns presence.

Who owns an item's content:

- Styled layer: content comes through data props (`label`, `icon`, `description`, `shortcut`);
  the host element changes only through `render` (a function; its props already carry
  `children`). Glaze decides the structure.
- Free-form content uses UI SDK's parts directly (`@ui-sdk/solid/<name>`) with the component's
  style functions (`@celados/glaze/stylex/<name>`); Glaze's own primitives are
  `@celados/glaze/primitives/*`.
- Never add `href`, `as`, or a children slot to the styled layer: no half-free conveniences. If
  the styled layer does not fit, use the primitive. Judge new components by this rule instead of
  discussing each one.
- Every styled component forwards native attributes and handlers (`id`, `data-*`, `aria-*`,
  `style`, `onKeyDown`, ...) to its host element; Glaze's own class and state attributes win.
  They are attributes of the host, not content.

## Checks

A change to what any story renders (components, patterns, styles, motion, stories) is done only
after its screenshots were looked at: `bun run sb:shot <story>`, rules in
[stories/AGENTS.md](stories/AGENTS.md). Typecheck and e2e do not see layout.

`bunx vp run check` (runs `lint`, `typecheck`, `skill:check`, `test:stylex-vars`; or run
`bunx vp run typecheck` / `bunx vp run lint` individually), `bun run test` (Storybook e2e),
`bunx vp run test:ssr`, `bun run test:ssr:hydration`. After changing
a map file, a DOM contract or a primitive's exports: `bun run migration:regen`.
After changing public modules, `package.json` dependencies or `files`: `bun run verify:consumers`.

## Standing rules

Public imports are grouped in [the Glaze skill](skills/glaze/SKILL.md);
consumer setup is in [README](README.md#downstream-package-contract).

Icons come from the project Sigil manifest. Add icons to `icons.json`, regenerate with
`sigil etch --output src/components/icons.tsx --jsx solid`, and commit the generated module.
Components are named `Icon<Name>` with no library prefix. The Fluid Functionalism slots come from
`sigil preset '{ name: "ff", set: "lucide" }'` (never `untitled-ui`: its license forbids redistribution).

Nothing Glaze renders shows the platform's scrollbar: every region that can overflow (a list,
a popup body, a table, a code view, a demo's scroll box) scrolls in Glaze's ScrollArea, FF's
overlay thumb; a list keeps its own element as the host with the ScrollArea inside it
(Select, Command, Listbox). A strip moved by its own controls hides the bar
(`scrollbarWidth: 'none'`); an editing surface (textarea, contenteditable) stays native, as
in FF. Enforced twice: the lint `glaze-repo/native-scroll` (an `overflow: auto | scroll` in a
style object) and the rendered check `tests/native-scrollbars.ts`, run over every story
(`tests/storybook/native-scrollbars.spec.ts`, popups opened) and every site page
(`scripts/site-check.ts`). An exemption is a disable comment with its reason, or an entry in
its `EXEMPT` list.

Storybook server for e2e and for showing a person (one server, the manager UI included): `bun run sb:ensure` once per task (reuses a running server, else starts it in the
background and waits), `bun run sb:stop` at the end. Never `pkill` or restart it by hand; a spec change needs no
restart (HMR). Details and re-run tips: [docs/storybook.md#e2e](docs/storybook.md#e2e).

The documentation site (`site/`, [docs/site.md](docs/site.md)) is Glaze's front door, a Solid start-mode
consumer of `@celados/glaze/*` on a Worker: read that doc before touching `site/`, and run
`bun scripts/site-check.ts` against `bun run site:dev` (`--dev`) after a change to it.

Storybook (`bun run storybook`, [docs/storybook.md](docs/storybook.md)) is where components are
browsed, reviewed and tested: every component state is a story, `bun run test` runs the
semantic e2e against story iframes, and CI publishes it under the site at
https://ui.celados.com/storybook/ nightly when `main` changed what either renders (dispatch
`site.yml` to deploy now). Browser checks run Playwright's Chrome for Testing
(`channel: 'chromium'`), never the system Chrome or the headless shell: see
[Browser](docs/storybook.md#browser). Fluid Functionalism is the design the
components follow, not a verification target: there is no reference build, Compare mode or pixel diff to run
against it (see [fluid-sync](docs/fluid-sync.md)). The documentation site is the exception: it is a port of
FF's site and is accepted by the design oracle against it ([site design oracle](docs/site.md#design-oracle)). The Explorer is retired; add stories, not
new browsing surfaces.

Glaze ships no font files: `font.sans` defaults to Inter, which apps load
themselves ([README Fonts](README.md#fonts)); Storybook loads it from
`@fontsource-variable/inter`.

Flutter's tokens come from the StyleX sources through `flutter/glaze/tool/glaze.tokens.json`:
after a token change run `bun run flutter:tokens`, then the Dart generator (lint fails when stale).

When public modules or their props types change, regenerate the [skill catalog](skills/glaze/references/catalog.md)
with `bun run skill:generate` (a new module needs a one-line purpose in `scripts/discovery-groups.json`, a new own primitive in `scripts/discovery-primitives.json`);
`skill:check` verifies coverage, generated content and links. Options are documented in the
props type's JSDoc, which the skill sends agents to: document a new option there.

**Read `node_modules/solid-js/skills/solid-2.0/SKILL.md` and `node_modules/solid-js/CHEATSHEET.md`
before writing or changing any Solid code, every time, including small edits**: Solid 2 is not
Solid 1, and memory of either is not enough. When delegating Solid work, put this rule in the brief: a
subagent does not inherit what you read. **A review of code that touches Solid goes through the
same guide**: `bun run review:plan` adds the cross-cutting `solid` rule to any change with Solid
code ([review router](docs/review-router.md#cross-cutting-rules)), and its output is the review
brief.

Style functions live in `src/stylex/<name>.ts`, public as `@celados/glaze/stylex/<name>`.

@AGENTS.local.md
