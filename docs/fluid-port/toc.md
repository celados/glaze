---
type: Reference
title: 'Fluid port: table of contents (Toc)'
status: active
description: >
  Toc is FF's TableOfContents: the rail of bars in the page margin that opens
  into a magnified list. What each of the four layers takes from FF's source,
  what Glaze reads differently and why, the API, the stories and the specs.
when: >
  Changing src/primitives/toc.ts, src/styles/toc.stylex.ts, src/stylex/toc.ts,
  src/motion/fluid/toc.ts or src/components/toc.tsx, the Fluid/Toc stories, the
  site's Toc page, the changelog's release rail or the home bento's Toc tile.
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-18T12:00:00+08:00 }
---

Source: FF `registry/default/table-of-contents.tsx`, its docs page
(`app/docs/table-of-contents/page.tsx`), its playground
(`lib/docs/playgrounds/table-of-contents.tsx`), the changelog's months rail
(`app/changelog/changelog-view.tsx`), the home tile
(`app/components/bento-previews.tsx`) and the design notes
(`skills/fluid-functionalism/references/craft.md#table-of-contents`), at the
revision the upstream sync took.
Every bullet of those notes is a requirement here; the site page's design
bullets restate them as Glaze builds them.

The NavMenu-list Toc of the Ark era (`attachFluidLinks`, a spanning "reading
window" background, a title) is retired with no variant and no shim: `toc` is
FF's component, under its old module path and name.

## The four layers

| Layer           | File                                                    | What it holds                                                                                                                                                                                                                                             |
| --------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primitive       | `src/primitives/toc.ts`                                 | `createToc` (FF's one scroll spy and the click that goes to a section), `createHeadings` (FF's `useHeadings`), `tocLevel` / `tocMinDepth`, `tocScrollerOf`, `tocDrawnScale`. No StyleX, no motion                                                         |
| Style functions | `src/styles/toc.stylex.ts`, `src/stylex/toc.ts`         | The rail, bars, panel, surface, ScrollArea parts, rows, labels, ghost, highlight and tooltip. Every place, scale and opacity is CSS `calc` over the root variables the motion writes and each row's `--toc-i`, so the server's HTML draws the closed rail |
| Motion          | `src/motion/fluid/toc.ts` (`@celados/glaze/motion/toc`) | `attachToc(nav, { highlight, scroller, onOpenChange })`: the open state, the one shared 0→1 magnification, the mark's head and tail, the cut rail's window and fades, the clip while the list scales, the fluid hover, the pointer and keyboard rules     |
| Styled          | `src/components/toc.tsx`                                | `<Toc>` on the three: the links, the ScrollArea, one shared Tooltip for cut labels                                                                                                                                                                        |

Size tokens: `size.tocPitch` (bars 10px apart, 8 compact) and `size.tocIndent`
(12px a level, 10 compact) beside the existing `segmentItem` row (28/24px).

## What carried over

- **Links are the bars.** A bar is a link drawn small: Tab and a screen reader
  reach every section while the rail is closed, nothing mounts on hover, and the
  current link carries `aria-current="location"` (`toc.tsx`).
- **Rail.** 2px bars at the pitch, 16/12/6px for levels 1–3 on the outer edge,
  the current one the foreground and the rest the foreground at 25%; 16px wide
  with an 8px hit area past each side (`nav::before`) (`toc.stylex.ts`).
- **Opening.** 100ms rest to open, 150ms to close, a tap or a click opens at
  once, a press outside closes, a pick closes and holds while the pointer stays
  on the rail; it opens around the pointed row and is brought back inside the
  view with 8px to spare (`motion/fluid/toc.ts`: `openAt`, `holdClosed`).
- **Magnification.** One shared value on `spring.moderate` (exit on its tween);
  the list whole by 30%, the bars gone by 40%, transforms only; labels clipped to
  the view while a cut list scales.
- **Long lists.** The rail cut to the view less 24px a side, the mark kept at
  its middle, 32px fades at an edge with more past it; the list cut to the view
  less 8px a side in Glaze's ScrollArea with the vertical scroll fade and no
  bar (`scrollbarWidth: 'none'`, FF's own choice for this list), opened scrolled
  so the pointed row stays under the pointer.
- **Rows and surface.** One fluid hover scope, 28/24px rows 2px apart, muted at
  rest; semibold current label over an `aria-hidden` ghost; the menus' Elevated
  surface (`layer.popover`, `shadow3`, `menuContainer` radius), 128–280px wide.
- **Mark.** Head on `spring.fast`, tail closing over the moderate tier on where
  the head was last drawn; the spy aims it in the frame it reads the scroll; a
  section change re-renders 2 rows (a `current` memo per row).
- **Spy.** The view is found (`tocScrollerOf`), scrolls are heard page-wide and
  only those that move the headings count; landing at `scroll-margin-top`
  (24px default); smooth unless reduced; `replaceState` only when the window
  scrolls; the spy stands aside until `scrollend` or 150ms; modified clicks
  left to the browser; keyboard-followed links hand focus to the heading (caret
  in an editor).
- **Scaled stage, reduced motion, keyboard.** Every distance crosses the drawn
  scale; reduced motion fades in 160ms and out 120ms with no travel; focus opens
  around the link, arrows/Home/End move, Escape closes, the highlight is the
  open row's focus indicator and the closed bar takes `brand.focusRing`.

## Read differently in Glaze

- **Tooltip.** FF wraps each row in its Tooltip trigger. UI SDK's
  `TooltipTrigger` owns its part's `data-slot`, gives an `<a>` `type="button"`
  and points `aria-labelledby` at the shared content, which would rename the
  link. Glaze keeps plain links and drives one shared `Tooltip` from a
  controller (`createTooltipController`), opened only while a label is cut and
  the list is open, on UI SDK's 600ms delay with FF's skip grouping, at once for
  keyboard focus in the open list (the row that opened it waits the delay, for
  the list to spread). It adds no ARIA (the link's text is the whole label) and takes
  no pointer (`tooltip` part, `pointer-events: none`), so appearing under the
  pointer never clears the row's highlight.
- **Items.** `TocItem` stays `{ id, label, depth? }` (Glaze's shape, the
  heading's own depth) where FF has `level` 1–3; `tocLevel` counts levels from
  the shallowest depth. Labels are strings (the tooltip shows them).
- **Accessors.** `createHeadings(container, { selector })` takes accessors and
  returns one; `createToc` takes `ids` / `activeId` accessors. Both are SSR-safe:
  the server renders the first section current and no headings.
- **Spy runs only when someone listens.** A controlled `activeId` with no
  `onActiveChange` spies on nothing.
- **Where open and the keyboard live.** FF keeps the open state, the pointer
  and keyboard rules in the component with the springs. Glaze keeps them in the
  motion (`attachToc`), not the primitive: when the rail opens, around which
  row, and which row the arrows reach are read from the drawn geometry (the
  pitch, the cut window, the drawn scale) the motion owns, and nothing mounts or
  unmounts (the list is always in the DOM), so the motion owns no presence. The
  primitive is what a rail of another look needs: the spy and the click.
- **Spy hand-over.** As FF, the spy stands aside while a click's scroll runs.
  A wheel, a swipe or a key during that scroll hands it back at once, so a
  scroll carried on past the clicked section moves the mark (FF keeps the
  clicked mark until the next scroll).
- **Stable items.** `createHeadings` keeps an unchanged heading's item, so a
  keystroke in one heading re-renders that row only.
- **Placement.** `styles` / `style` place the rail (FF's `className`).
- **Changelog.** Glaze's changelog is one block per release, not per month, so
  the months rail is a releases rail (`nav[aria-label="Releases"]`, about 60
  bars: the cut-rail mode), and the current release's timeline dot grows a step
  on the moderate CSS spring.
- **Home tile.** FF's "2 flavors" section reads "4 layers" (Glaze has one
  flavor); the tile's pane carries ScrollArea's overlay bar like every Glaze
  scroller. Carousel moved to a medium band as FF's did, its slide 120px tall.
- **Playground.** FF's is a tiptap Markdown editor; Glaze's article is editable
  text with its headings in place (`createHeadings` follows a rename or a
  deletion on the keystroke). Side and levels are the controls.

## API before → after

| Before                                                                                                  | After                                                                                           |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `<Toc title rootMargin root threshold toc items onActiveChange(ids[]) size styles render>`              | `<Toc items side activeId onActiveChange(id) size class style styles render>`                   |
| `createToc({ ids, rootMargin, root, threshold, onActiveChange })` → `{ activeIds, activeId, isActive }` | `createToc({ ids, activeId?, onActiveChange? })` → `{ activeId, isActive, navigate, scroller }` |
| `tocIndentLevel(depth, min)` (0–3)                                                                      | `tocLevel(depth, min)` (1–3)                                                                    |
| —                                                                                                       | `createHeadings(container, { selector })`                                                       |
| Named by `title` ("On this page")                                                                       | Named "Table of contents" (`aria-label` overrides)                                              |

Downstream call sites: [downstream migration](../ui-sdk-migration/downstream-migration.md#toc-becomes-ffs-rail).

## Stories and specs

`Fluid/Toc`: Default, KeyboardOpen, SideRight (createHeadings, a cut label),
Compact, LongList, Controlled, Scaled, Primitives; `Probes/TocDiagnostics`.
Hover, mid-open and reduced-motion states are driven by
`tests/storybook/toc.spec.ts` (delays, pick, keyboard, spy and mark, cut rail
and list with no native scrollbar, tap, reduced motion, controlled, tooltip,
scaled stage, unmount); `toc-diagnostics.spec.ts` checks a router's
`data-active` on every link changes nothing. SSR: `tests/ssr/components/toc.test.tsx`,
hydration: `tests/ssr/hydration/components/toc.*`.
