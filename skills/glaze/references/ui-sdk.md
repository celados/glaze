---
type: Reference
title: Building on UI SDK, Glaze's behavior layer
description: >
  Where UI SDK's own skill and docs are at the version Glaze pins, the capability map from a hard
  surface (canvas, reorder, spans, sheet, virtual list, cell grid, chat log, undo) to the
  @ui-sdk/core behaviors and the upstream sink tile that composes them, how to open a tile or
  example at the tag, porting a React tile to a Glaze primitive, and the Glaze finish.
---

# Building on UI SDK

Glaze's behavior is [UI SDK](https://github.com/vercel-labs/ui): keyboard navigation, focus,
selection, dismissal, popups, drag and drop, gestures and the ARIA they need. Every Glaze
component is a UI SDK component with Fluid Functionalism's look and motion on top, and anything
the catalog lacks is built the same way: UI SDK behaviors first, Glaze's style and motion
second. Read this before building a surface no component covers (a canvas, anything dragged,
resized or drawn, a calendar with events, a long list, a bottom sheet, a cell grid, a chat log,
undo) or before adding a UI library for one.

| Layer | Owner | Where it is documented |
| --- | --- | --- |
| Behavior | A UI SDK component, or a primitive of your own (`definePrimitive` + behaviors) rendered with `createParts` | UI SDK's skill and docs (§1); the capability map (§2) |
| Look and motion | Glaze tokens, style functions, `data-*` state styling, `motion/*` | [The Glaze System](system.md); [SKILL.md](../SKILL.md#a-primitive-of-your-own) |
| Business and async state | The app, entering the block as controlled props | The app's framework skill (Solid 2: the `solid2` skill's `ui-sdk-blocks.md`) |

Flutter has the same model on rill: [Glaze for Flutter](flutter.md).

## 1. UI SDK's own skill, at the version Glaze pins

UI SDK ships an agent skill and docs inside its packages. They are the API reference; this page
does not repeat them. Read them before writing a part; never read `dist/*.js`.

| File | Read |
| --- | --- |
| `skills/ui-sdk/SKILL.md` (in `@ui-sdk/core`) | First: the rules for every path, and which path you are on |
| `skills/ui-sdk/references/build-interface.md` | An interface from catalog components: the "person needs to → component" table |
| `skills/ui-sdk/references/create-component.md` | A component or behavior UI SDK doesn't ship: spec, `definePrimitive`, the blocks, rendering |
| `skills/ui-sdk/references/patterns.md` | Tested snippets the blocks leave to you: grid `move`, derived state, internal selection, focus recovery |
| `skills/ui-sdk/references/{agent-ready,testing}.md` | Every path ends with these |
| `docs/llms.txt` (in `@ui-sdk/solid`) | Solid component pages (`docs/components/<name>.md`) and guides (`rendering`, `custom-parts`, `state-and-events`, `controllers`, `popups`, `server-rendering`); `docs/core.md` is the whole Core section, searched by heading |

UI SDK is a peer of Glaze: the app installs official `@ui-sdk/core` and `@ui-sdk/solid` beside it,
at the version Glaze's `peerDependencies` name, and the upstream tag is that version:

```sh
G=$(readlink -f node_modules/@celados/glaze)           # monorepo: apps/<app>/node_modules/@celados/glaze
rg -o '"@ui-sdk/(core|solid)": "[^"]+"' "$G/package.json"   # the peer range
ls node_modules/@ui-sdk/core/skills/ui-sdk             # the installed skill
```

Read the files there, or at the upstream tag with `ctx` (the tag goes URL-encoded into the ref):

```sh
R='github://vercel-labs/ui@%40ui-sdk%2Fcore%400.1.0-beta.14'
ctx read "$R/packages/core/skills/ui-sdk/references/create-component.md"
ctx read "$R/apps/docs/content/docs/core/behaviors"     # behavior guides as source
```

`main` is newer than the pinned version: a name it uses may not exist in yours. The tag decides.

## 2. Find the behavior: the capability map

Your prior for these surfaces is a dedicated library (xyflow, dnd-kit, Pragmatic drag and drop,
TanStack Virtual, FullCalendar, vaul, use-stick-to-bottom, fuse.js, date-fns) or `div`s with
pointer handlers. In a Glaze app the behavior already exists in `@ui-sdk/core`, with keyboard
paths, focus, ARIA, screen-reader messages, right to left and server rendering, and it composes
with the catalog. A second library brings a second focus and keyboard model the rest of the
screen does not share.

Catalog components (Select, Dialog, Tree, Resizable, Waterfall…) come from Glaze's
[catalog](catalog.md) and UI SDK's `build-interface.md`. This table is for what sits beyond them:
the behaviors, and the upstream [sink](https://ui-sdk.dev/sink) tile that combines them into a
working surface. Tile ids are `<group>-<name>`; §3 opens them.

| The surface | Behaviors (`@ui-sdk/core` unless noted) | Sink tiles |
| --- | --- | --- |
| Node canvas, whiteboard, map: pan, zoom, move, connect ports | `createViewport`, `createMove`, `createConnect`, `live`, `css` | `motion-canvas`, `drag-patch`, `studio-map`, `studio-slide`, `motion-stickies` |
| Reorder a list or grid by drag and keyboard; an outline | `createReorder`, `createTreeReorder` ([drag and drop](drag-and-drop.md)) | `motion-layers`, `motion-palette`, `motion-outline` |
| Cards between columns | `createTransfer` | `motion-board` |
| Events on a time axis: draw, move, stretch, stack overlaps | `createSpans`, `stackSpans`, `isSpanFree` | `motion-day`, `studio-week`, `motion-timeline` |
| Rubber-band selection | `createLasso`, `createSelection` | `motion-lasso`, `drag-lasso` |
| Resize boxes and windows; split panes | `createResize`; the `Resizable` component | `drag-windows`, `motion-frame`, `overlays-split` |
| Swipe a row to reveal actions | `createSwipeActions` | `motion-swipe` |
| Bottom sheet, throw, pull to refresh, rubber band | `bindDrag`, `createVelocityTracker`, `solveSpring`, `rubberBand`, `projectDistance`, `sheetPhysics` | `motion-sheet`, `motion-throw`, `motion-pull`, `drag-band` |
| A drag of your own, with a ghost and edge auto-scroll | `bindDrag`, `dragThreshold`, `bindDragPreview`, `createAutoScroll` | `motion-tags`, `motion-dates`, `drag-sidebar` |
| Press and hold, repeat, scroll wheel picker, radial menu | `bindHold`, `bindRepeat`, `bindScrollPicker`, `sectorOf` | `motion-hold`, `motion-guests`, `motion-wheel`, `motion-radial` |
| A 2D area (color plane) | `createArea` | `motion-color` |
| Thousands of rows | `createVirtualizer` | `collections-ten-thousand`, `studio-film` |
| A chat or log that follows new lines | `createStickToBottom` | `studio-chat`, `collections-sync-log` |
| Spreadsheet: cells, ranges, copy and paste | `createGridFocus`, `createCellRange`, `cellsToText`, `textToCells` | `language-sheet` |
| A grid of choices (seats, emoji) | `createGridFocus`; `fuzzyScore`, `announce` | `language-seats`, `studio-emoji` |
| Arrow keys across a free layout | `spatialMove`, `nearestInDirection` | `language-keyboard`, `language-map` |
| A tree from paths; tri-state checks | `treeFromPaths`, `createTreeCollection`, `toggleTreeChecked`, `treeCheckedStates` | `collections-music-folder`, `collections-offline-sync` |
| Rename in place | `createInlineEdit` | `collections-rename` |
| Undo and redo; a change history | `createUndoStack`; `createHistory`, `stageChanges` | `studio-notes`, `collections-board-history` |
| Preview before committing (hover a theme, a rating) | `createPreview` | `motion-theme`, `language-rating` |
| Stacked overlays and confirms from code | `createOverlays`, `createConfirm`, `OverlayHost` | `overlays-stack`, `overlays-tokens` |
| A popup or anchored layer of your own | `createPopup` with `popup*`; `bindLayer`, `position`; `bindPersistentLayer` | `overlays-discard`, `overlays-line-comments`, `overlays-player` |
| Keyboard shortcuts and their hints | `useShortcut`, `useShortcutHint`, `registerShortcut`, `matchesShortcut` (`/shortcuts`) | `overlays-quick-keys`, `language-shortcuts` |
| Mentions and tokens in text | `TriggerMenu`, `TokenInput` | `collections-chapter-prompt`, `language-recipients` |
| Rank and highlight search matches | `fuzzyScore`, `matchRanges`, `matchSegments` (`/text-match`) | `language-city-search` |
| Locale numbers, money, dates, ranges | `/number`, `/date` | `language-amount`, `language-price`, `language-ranges`, `language-parse-date` |
| Color math: contrast, gamut, mixing | `/color` | `forms-contrast`, `forms-brand-color` |
| Screen-reader messages | `announce` | `language-announce` |
| Theme and persisted preferences | `Preferences`, `createColorScheme`, `createPreference` | `overlays-theme` |
| Collapsed content that find-in-page reveals | `bindFindable`, `hiddenAttrs` | `collections-hidden-passage` |
| An agent operating the interface | `createAgent`, `elementOf` (`/agent`) | `language-agent`, `collections-board-history` |

The table is a starting point, not the inventory. The full map is generated from the tiles' code:
`apps/docs/app/sink/bento/uses.generated.ts`, tile id → every UI SDK name it uses. Each
behavior's API is the Behaviors section of `docs/core.md` ("All Behaviors" maps jobs to helpers).

## 3. Open a worked example

None of these ship in the npm packages; read them in the repository at the same tag (`$R` above).

| Path | What it holds | Framework |
| --- | --- | --- |
| `examples/components/<name>/solid/` | Every catalog component and its variants (`controller`, `data`, `render`, `virtual-focus`, `rtl`…) | Solid |
| `examples/{core,guides,experiments}/solid/` | Primitives of your own rendered in Solid (rating, reactions, sortable); the primitive is the `.ts` one directory up | Solid |
| `examples/behaviors/react/` | One behavior per file, with variations (`viewport-fit`, `reorder-grid`, `spans-week`, `virtualizer-jump`…) | React shell |
| `apps/docs/app/sink/tiles/<group>.tsx` | The sink: several behaviors composed into a realistic surface | React shell |
| `tests/specs/` | The keyboard, focus and ARIA scenarios each component is held to | Playwright |

Prefer a Solid example when one exists; otherwise `examples/behaviors` for one behavior and the
sink for a composition.

```sh
ctx read "$R/apps/docs/app/sink/bento/uses.generated.ts" --search 'createSpans'    # tiles that use a name
ctx read "$R/apps/docs/app/sink/tiles/motion.tsx" --search '"motion-day"'          # the tile; its Demo names the component
ctx read "$R/apps/docs/app/sink/tiles/motion.tsx" --search 'createSpans'           # the primitive that uses it
ctx read "$R/examples/behaviors/react"                                             # file list
```

A tile file runs to thousands of lines and folds into an outline; navigate it with `--search` and
`--section` rather than reading it whole. For a search across many files, clone the tag into `.scratch/`
(`git -c advice.detachedHead=false clone -q --depth 1 --branch "@ui-sdk/core@<v>" https://github.com/vercel-labs/ui`).
A tile id from this page can be missing at an older tag: find the name in that tag's
`uses.generated.ts`. To watch a surface work before reading it, the live sink filters by name,
tile or group (it runs `main`): `https://ui-sdk.dev/sink?uses=createSpans`, `?only=motion-day`,
`?only=motion`.

## 4. Port a tile or behavior example to a Glaze primitive

A tile or behavior example is a primitive written with
`definePrimitive({ name, state, live, api, slots, agent })`, which has no framework code;
`createParts(primitive, { slot: "tag" })`; and a React shell that renders the parts. Only the
shell is React.

1. **Copy the primitive unchanged** into its own `.ts` file. It imports only `@ui-sdk/core`
   entries; anything else in it is demo data. Rewrite those imports to
   `@ui-sdk/core` (below).
2. **Render it** with `createParts` from `@ui-sdk/solid/primitive`. UI SDK's
   `rendering` and `custom-parts` guides show the shape; `examples/core/solid/` is a complete one.
3. **Rewrite only the shell** in the app's framework. In Solid 2, the `solid2` skill's
   `ui-sdk.md` lists what a React shell gets wrong (function-child state, keyed `<For>`). The
   shell's `useState`, `useEffect` and `useMemo` are demo plumbing: interaction state stays in the
   primitive's store; business and server state reach it as controlled options (`<key>`,
   `default<Key>`, `on<Key>Change`, mapped by the primitive's `sync`; `create-component.md`
   step 2). `use*` helpers (`useShortcut`, `usePreference`, `useAsyncOptions`) have Solid versions
   of the same name in the same entry; they take accessors.
4. **Keep `live` as it is.** A key in the primitive's `live` (viewport, drag drafts, hover)
   changes every frame, and a slot's `live(...)` writes its attributes straight to the element
   without rendering the part again. Moving that value into framework state re-runs the shell per
   frame. `css({...})` is the slot's inline style as a server-safe string; state still reaches CSS
   as `data-*` attributes.
5. **Drop the tile's stylesheet.** `tiles/<group>.css` is the demo's look; keep only structural
   rules a behavior needs (`position`, `touch-action`) and take the look from §5.

### Imports

Import UI SDK from the official packages Glaze declares as peers: `@ui-sdk/core` for the core
root (`definePrimitive`, `createChange`, `live`, `css`, `createViewport`, `bindDrag`,
`createRovingFocus`, `createSpans`…) and its entries (`/number`, `/date`, `/text-match`,
`/gesture`), `@ui-sdk/solid/primitive` for `createParts`, `@ui-sdk/core/testing` for tests,
`@ui-sdk/solid/<name>` for a component's parts. Install them at the version Glaze's
`peerDependencies` name, so one core runs. Never import `@ui-sdk/core/internal/*`. Report a UI
SDK defect upstream (`vercel-labs/ui`); Glaze tracks it in its backlog.

## 5. The Glaze finish

The behavior is half the work: the block gets Glaze's tokens, style functions and motion so it
reads as part of the same product ([a primitive of your own](../SKILL.md#a-primitive-of-your-own)).

- The primitive owns behavior and exposes state as `data-*` attributes and CSS variables; it
  carries no look.
- Glaze's style layer owns the look: a style function's output spread on each part (reuse the
  nearest Glaze part's function: `stylex/control-frame`, `stylex/menu` / `stylex/listbox` rows,
  `stylex/fluid-hover`, `stylex/dnd`), tokens for every color, space, radius and duration.
- State motion is CSS on `data-*` (`data-starting-style`, `data-ending-style`). JavaScript motion
  only for what CSS cannot do (pointer-following, springs), from `@celados/glaze/motion/*` or the
  behavior's own physics, and never owning presence.

A composed surface reused across apps belongs in Glaze as a pattern (`patterns/`), not a library
component.

## Verify

- Every pointer path has a keyboard path; the tile shows which (Alt + arrows to nudge, Space to
  pick up, Enter to connect). Exercise both.
- The screen-reader message for each change (`announce`, a behavior's `message` option) reads as
  a sentence.
- Right to left, and server rendering then hydration, for anything a page renders on the server.
- Test a primitive of your own per UI SDK's `testing.md` with `@ui-sdk/core/testing`
  and `globalThis.__UI_SDK_STRICT__ = true` so its development warnings fail; the matching file in
  `tests/specs/` lists the scenarios worth copying.
