---
type: Reference
title: 'Fluid port: navigation menu, pagination, toc, tour'
status: active
description: >
  The navigation primitives: what each takes from
  which Fluid Functionalism part, the recorded differences, the API changes and
  the review stories.
when: >
  Changing solid/navigation-menu, solid/pagination, solid/toc or solid/tour,
  src/motion/fluid/links.ts, or reviewing their Fluid/* stories.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T23:30:00+08:00 }
---

FF has none of these four components. Each is drawn from the FF part nearest to
it, and each story file has `Reference*` stories on those parts for the Compare
pane. The stories render on the review stage (`stories/fluid/review-stage.tsx`);
semantic e2e is in `tests/storybook/{navigation-menu,pagination,toc,tour}.spec.ts`.

## Shared: `attachFluidLinks` (`src/motion/fluid/links.ts`)

FF NavMenu's three layers for a list whose keyboard belongs to someone else (the
tab order, or Zag): one fluid hover highlight (`fast`), a "current" background
that springs (`moderate`) to cover every current item from the first to the last,
and a keyboard ring (`fast`). It moves no focus and owns no keys, unlike
`nav-menu.ts`. Rows are registered by element, not through the shared
`data-fluid-hover-index` scan: a submenu renders inside the bar before Zag moves
it to the viewport, and its own numbered rows must not join the bar's list.

## Pagination (`pagination`)

- **Pages.** FF TabsSubtle: cells on the control height (squares, so numbers line
  up), the current page on the `active` tint springing to the next page, the hover
  highlight gliding over the pages, the keyboard ring. The label swaps to semibold
  through a ghost copy, so a cell never widens.
- **Triggers.** Ghost icon Buttons (`internal/press`): chevrons for Prev/Next,
  to-line arrows for First/Last; children add a text label beside the glyph.
- **Gaps.** A muted `…` glyph on a cell's box.
- **New parts.** `Pagination.List` renders Ark's page window by default (Items
  and Ellipses) and owns the layers; `Pagination.PageText` ("Page 2 of 10") for a
  compact pager. `disabled` on the root (Glaze addition, FF Button's convention).
- Not a roving list: every page stays in the tab order, as Ark has it.

## Toc (`toc`)

Retired here: Toc is now FF's TableOfContents, recorded in [toc](toc.md).

## Navigation menu (`navigation-menu`)

FF's vertical `NavMenu` stays its own module (`nav-menu`); this is the
horizontal bar with submenus.

- **Bar.** FF TabsSubtle cells; the trigger whose submenu is open sits on the
  `active` tint (a Dropdown trigger's pressed color) and the tint springs to the
  next trigger as the pointer moves along the bar. The chevron is the Select
  trigger's glyph, turning over on open (CSS on the `moderate` duration).
- **Viewport.** The Dropdown popup surface (`layer.popover`, level-3 shadow, menu
  container radius) unfolding from its top edge on `moderate`
  (`attachFluidPopupState` over Ark's presence, with a sentinel animation keeping
  the closing part mounted through the exit tween). Zag measures each submenu;
  the size and the horizontal position move with CSS transitions on the
  `moderate` duration (they follow Zag's measurements and cannot spring). Aligned
  to the trigger's start by default (FF dropdowns open `align="start"`).
- **Submenus.** Dropdown rows with an optional glyph (the hover stroke cue) and a
  muted description line, on one fluid hover. Content slides 16px between
  submenus in the direction of travel.
- **API.** `Viewport` renders Ark's ViewportPositioner and Viewport together
  (`align`, `positionerStyles`); `Trigger` draws its chevron (Ark's
  `ItemIndicator` and the arrow `Indicator` are gone: FF popups have no arrow);
  `Link` takes `icon` and `description` inside a submenu.
- **Known limit.** Zag sizes the viewport only for a value set while the viewport
  exists: a `defaultValue` opens an unmeasured (empty) viewport. Open after mount
  (the `Open` stories do).

## Tour (`tour`)

- **Card.** The primitive Popover's panel (FF ColorPickerPopover): two surface
  levels up, the level-3 shadow, container radius, 12px inset, Popover title and
  description type; it unfolds from the side it opens on (`moderate`) and plays
  its exit tween before Ark unmounts it.
- **Scrim.** The dialog's (`colors.scrim`, fading on `slow`); Zag clips the target
  out of it. The spotlight marks the target's edge with a 1px white-at-50% hairline.
- **Close.** The dialog's ghost compact ✕.
- **Actions.** Fluid Buttons by action: next and dismiss `primary`, prev
  `tertiary`, skip `ghost`, a custom action `secondary` (`variant` overrides).
- **Progress.** `Tour.ProgressDots` (new, decorative): CarouselDots' bars, the
  current step a 24px pill; `Tour.ProgressText` in the caption type.
  `Tour.ActionGroup` (new) pushes the actions to the end of the Control row.

## Review stories

| Story                   | Look at                                                                      | Reference                                            |
| ----------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------- |
| `Fluid/Pagination`      | Default, Boundaries, Labels, Compact, Disabled, With table                   | `ReferenceTabsSubtle`, `ReferenceButton`             |
| `Fluid/Navigation menu` | Default (hover along the bar), Open, Open narrow, No viewport, Disabled item | `ReferenceTabsSubtle`, `ReferencePopup`              |
| `Fluid/Tour`            | Default (start it), Dialog step, Target step, Last step                      | `ReferencePanel`, `ReferenceDialog`, `ReferenceDots` |
