---
type: Reference
title: 'Fluid port: carousel, file upload, listbox, marquee'
status: active
description: >
  The collection primitives: what each takes from
  which Fluid Functionalism part, the recorded differences, the review
  stories and their reference cases.
when: >
  Changing solid/carousel, solid/file-upload, solid/listbox or solid/marquee
  (or the upload-queue block's intake, `patterns/blocks/upload-queue`), or reviewing their Fluid/* stories.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T23:30:00+08:00 }
---

FF has none of these as components. Carousel, file upload and listbox are drawn
from the FF part nearest to each, and their stories reproduce that part's FF
docs example so Compare shows like for like: the reference cases in
`cases-collections.tsx`
render FF's own parts with the data of
`fixture-data-collections.ts`.
Marquee has no chrome and no reference. Semantic e2e: `tests/storybook/{carousel,
file-upload,listbox,marquee}.spec.ts`.

## Carousel (`carousel`)

- **Source.** FF CarouselDots and its doc page (`app/docs/carousel-dots/page.tsx`): the
  dots are the indicators, the doc demo's slide (`size-40`, `border-border/60`,
  `bg-background`, container radius, `text-body`) is the stories' slide, and `gap-3`
  separates slides and dots. Ark Carousel owns paging, snap points, the region and slide
  roles, indicator keys (arrows, Home, End) and the triggers.
- **Indicators.** `CarouselIndicatorGroup` is CarouselDots (`attachFluidDots`, unchanged):
  inside a `Carousel` it reads the pages and spreads Ark's indicator props on the dots
  (`aria-current` kept from FF); alone it is the controlled FF component, which the
  `Dots*` stories compare with FF's.
- **Autoplay.** The dots' clock drives it (the fill and the page change are one timer), not
  Zag's: `autoplay` on `Carousel` holds while the pointer is over the slides (FF's demo),
  while focus is inside and during a drag; reduced motion turns it off (FF).
- **Triggers.** Icon-only ghost FF Buttons with chevrons, disabled at the ends unless `loop`.
  FF has no carousel arrows; the ghost Button is its quietest control.
- **Difference.** FF's demo swaps a label that slides 24px sideways on the `moderate`
  spring; an Ark carousel scrolls a track of slides (native smooth scrolling). The resting
  frames match; the transition does not.
- Export names follow Ark (`Carousel`, `CarouselItemGroup`, `CarouselItem`,
  `CarouselControl`, `CarouselPrevTrigger`, `CarouselNextTrigger`,
  `CarouselIndicatorGroup`); `CarouselDots` is gone (#46 decision 2).

## File upload (`file-upload`)

- **Source.** FF InputMessage's attachments (`registry/default/input-message.tsx`): the
  dropzone is the composer box (`surface-2` fill and shadow, container radius) whose 1px
  edge is recolored in place with FF's precedence: a file dragged over it → the focus
  blue, keyboard focus → ink at 20%, hover → `border`. The tiles are FilePreviewTile:
  80px FileThumbnails with the hover-revealed dark remove badge (fixed contrast in both
  modes, a "Remove" tooltip, visible on keyboard focus), popping in and out on `fast` and
  sliding into gaps (`attachFluidChips` with `height: false`).
- **Dropzone content.** FF's composer has a text field, not a drop target: the glyph (muted
  at 1.5, ink at 2 while dragging, FF's icon language), a 13px title that reads "Drop to
  add" while dragging (FF swaps its placeholder the same way) and a muted 12px line are
  Glaze's. The dropzone is the button (Ark: Enter/Space and click open the picker); a
  separate `FileUploadTrigger` is a secondary FF Button, kept outside it so no button
  nests in a button.
- **List layout.** `layout="list"`: rows with a 32px FileThumbnail, the name, Zag's size text
  and a compact ghost remove Button. FF has no such row; it reuses the tile's parts at the
  control height.
- **Differences.** FF animates the attachment row's height (`moderate`, no bounce) as it
  fills and empties; the list here takes its height at once. FF keeps the tiles inside the
  composer above its text field; the primitive puts them under the dropzone.
- **Upload queue block.** `patterns/blocks/upload-queue` takes its intake from the primitive (the
  dropzone box, the picker, the hidden input; Ark's accepted list stays empty and every
  accepted batch goes to the queue, which keeps its own limit and rows) and shows a
  FileThumbnail as the leading cell of rows that carry a `File`. Its recipe moved to
  `patterns/blocks/upload-queue/styles.stylex.ts`.

## Listbox (`listbox`)

- **Source.** FF's inline Dropdown panel (`registry/radix/dropdown.tsx` `Dropdown`, the
  Dropdown docs' Basic and Groups examples) with MenuItem rows: `w-72` panel at `p-1` on
  the popover layer with shadow 3, rows on the control height with the glyph and the
  ghost-weighted label, the tick drawn on (`attachFluidCheck`), group labels and the
  separator of DropdownLabel/DropdownSeparator, menu radii under every shape.
- **Overlays.** `attachFluidListbox`: one fluid highlight that fades in from the checked
  row on a fresh pointer session (FF `from={checkedRect}`), the checked background
  springing between rows (single) or merging and splitting over runs (multiple; a group
  boundary breaks a run), and FF's focus ring 2px outside the keyboard row. Zag keeps DOM
  focus on the list (`aria-activedescendant`), so the binding reports the keyboard row;
  the ring is earned by navigation keys or a keyboard focus and follows the highlight until
  focus leaves (FF's keyboard gate).
- **Behavior.** Ark: `single`, `multiple` and `extended` selection, `deselectable`,
  typeahead, Home/End, disabled rows skipped, `loopFocus`. Disabled dims the list and takes
  it out of the tab order.
- **Difference.** FF's inline panel paints no corner radius (its `Elevated` gets no shape
  class; the popup has `rounded-xl`). The listbox takes the popup's menu container radius.

## Marquee (`marquee`)

- The beUI Marquee (one CSS animation over a hand-cloned track, `speed` in seconds per loop)
  becomes the Ark Marquee: Zag measures the content, derives the duration from `speed`
  (px/s), copies the content as `autoFill` needs and pauses on pointer or focus inside
  (`pauseOnInteraction`, on by default here). Copies after the first are `inert` besides
  Zag's `aria-hidden`, so their controls never take focus.
- Glaze supplies the keyframes, the play state (`paused`, reduced motion holds the content
  at its start) and an optional edge mask (`fade`, colorless so it works on any surface).
  No FF skin, by design (#46).
- API: `side` (`start`, `end`, `top`, `bottom`), `speed`, `spacing`, `reverse`, `paused`,
  `delay`, `loopCount`, `autoFill`, `pauseOnInteraction`, `fade`, `aria-label`. The old
  `direction`, `gap` and `pauseOnHover` are gone.
