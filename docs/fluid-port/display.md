---
type: Reference
title: 'Fluid port: progress, avatar, hover card, tree view'
status: active
description: >
  The display primitives: what each takes from
  which Fluid Functionalism part, the recorded differences and the review
  stories.
when: >
  Changing solid/progress, solid/avatar, solid/hover-card or solid/tree-view,
  or reviewing their Fluid/* stories.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T22:00:00+08:00 }
---

FF has none of these four components. Each is drawn from the FF part nearest to
it, and each story file has a `Reference*` story on that part for the Compare
pane. The stories render the components directly on a review stage with the
fixture's geometry (`stories/fluid/review-stage.tsx`); no Explorer fixture was
added. Semantic e2e runs on the stories: `bun run test:storybook`
(`tests/storybook/`).

## Progress (`progress`)

- **Bar.** CarouselDots' progress pill (registry/default/carousel-dots.tsx): a 6px capsule in
  the ink at 15%, a full-width fill in the ink at 40% slid in from the left, never scaled.
  `attachFluidProgress` springs the slide on the `moderate` tier (a value change is short
  travel that must land exactly); the first value and reduced motion write without motion.
  Ark's inline `width` on the range is dropped.
- **Ring.** The Spinner's box (the density's control height, the Button's loading glyph box),
  3px round-capped stroke in the same two tones; the arc length springs like the bar
  (`--progress`). Indeterminate, it runs the Spinner's 2s travel with the 15%–40% dash breathing.
- **Indeterminate bar.** FF has none: a 40% pill sweeps the track on the Spinner's 2s period.
  Reduced motion fades it in place instead (FF keeps fades, drops travel).
- **Label and value.** The Slider's label row type (13px, the value muted and tabular). `inline`
  on the root lays a ring and its label out in a row.
- Upload queue (blocks) wears the primitive's capsule; its success fill keeps the success color.

## Avatar (`avatar`)

- FF draws avatars inline in its sidebar: the image is `size-5 rounded-full` with the inset ink
  edge (`outline-black/10`, `dark:outline-white/10`, as on its file thumbnail and card media);
  initials sit on `bg-muted-foreground text-background` at 10px (the app-sidebar block).
- Sizes: `sm` is FF's 20px, `md` (default) the density's control height so an avatar beside a
  button lines up, `lg` 48px. The initials are 8px at `sm` (0.4 of the box, as at `md`; FF's 10px
  fills the circle with two letters) and a little under half the box above.
- The agents `MessageAvatar` now wears the primitive at `md` (was a 28px muted circle).
- The reference case `fluid-avatar` (verification/fluid/reference/cases-display.tsx) renders FF's
  markup with the rows of `verification/fluid/fixture-data-display.ts`.

## Hover card (`hover-card`)

- The card is the primitive Popover's panel (from FF's ColorPickerPopover): two surface levels up
  with the level-3 shadow, container radius, 12px inset, `attachFluidPopup` on the `moderate`
  tier with the side-following origin. It stays mounted and hidden while closed, so the exit
  tween runs and a re-hover during the exit reverses it.
- API follows the Popover's flat shape: `HoverCard`, `HoverCardTrigger`, `HoverCardContent`,
  `HoverCardTitle`, `HoverCardDescription`. The old namespace (`HoverCard.Root`, `Positioner`,
  `Arrow`, `ArrowTip`) is gone; FF popups have no arrow.
- The trigger is Ark's button drawn as an inline link (FF has no link component): the ink text,
  an underline lifting from the strong border tone to the ink on hover or while open (80ms), the
  1px focus-ring color. Render an `<a>` through `render` for a real link.
- Ark's hover card content has no role; it is supplementary, so what it shows must be reachable
  without it.

## Tree view (`tree-view`)

- The beUI FileTree (already on Ark tree view) rebuilt as FF's nested sidebar menu
  (registry/default/sidebar-menu.tsx and the "Nesting"/wiki examples of app/docs/sidebar):
  `attachFluidSidebarMenu` draws the gliding hover, selection and keyboard-ring layers across all
  visible rows; folders fold on `createCollapse` with the sub-menu's guide line (`ml-[15px]`,
  1px border, `pl-2`); top-level rows are `navRow`, nested rows `navSub`; labels take the ghost
  span weight treatment and light with the hover; the leading glyph's stroke thickens when lit.
- A folder row carries FF's trailing chevron in a 24px slot, sprung 90° on the `fast` tier,
  shown at rest only while closed and revealed on the row's hover or keyboard focus.
- Ark owns the semantics: `rovingFocus: false` (new option of `attachFluidSidebarMenu`) leaves
  the tab stop and arrow keys to Ark. Roles are `tree` / `treeitem` / `group` with explicit
  levels; a collapsed group is `aria-hidden` and `inert`.
- FF semantics: a folder only expands and collapses, the selection stays on files. Disabled rows
  stay focusable (aria-disabled), never light and never activate (unchanged from FileTree).
- API: `expandedIds`/`defaultExpandedIds`/`ariaLabel` became `expandedValue`/
  `defaultExpandedValue`/`aria-label`; `icon` is an icon component (the lit stroke cue needs it),
  not an element; `indent` and `classNames` are gone (FF geometry; `styles`/`class`).
- Removed: `src/motion/file-tree.ts`, `src/styles/file-tree.stylex.ts`, `src/react/tree-view.tsx`.
