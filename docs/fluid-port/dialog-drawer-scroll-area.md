---
type: Reference
title: Fluid port: dialog, drawer, scroll area
status: active
description: >
  Surface level, dialog, drawer (mobile drawer) and scroll area ports and their recorded differences (Phase 2).
when: >
  Re-porting, reviewing or syncing this component, or adding a recorded difference or Glaze addition for it.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T12:00:00+08:00 }
---

# Phase 2: Dialog, Mobile drawer, Scroll area

- **Surface level through context, not CSS alone.** `src/components/surface.tsx`
  carries FF's `SurfaceProvider`/`useSurface` as a Solid context, which (unlike
  CSS inheritance) crosses `Portal`. A dialog sits at `min(substrate + 4, 8)`:
  its background and shadow come from `surfaceStyles(level)` (literal lookups,
  FF `surfaceClasses`) and it applies `surfaceScope[level]` so `layer.popover`
  inside it resolves one step higher. A raised part that portals to `<body>`
  (the Dropdown) re-applies the scope itself through `useSurfaceScope()`; with no
  provider it applies nothing, so an app's own root scope is never overwritten.
  Contexts cannot default to `undefined` in Solid 2: the substrate context uses
  `0` for "nothing provided".
- **Panels animate from `data-state`.** `src/motion/fluid/panel.ts` is the one
  attachment for the dialog, scrim and drawer: motion values for opacity, scale
  and a percentage x/y, one transform string written from them (identity
  components omitted, like framer-motion's builder). The behavior layer keeps
  the parts mounted through the `retainExit` presence sentinel (an animation
  that outlives the exit tween by 40ms) instead of FF's `mounted` state.
- **Non-modal means no scrim**: Radix renders no overlay for `modal={false}`;
  the dialog mirrors it through a context set by `Dialog`.
- **FF's base layer is part of the look**: headings `text-wrap: balance`,
  paragraphs `pretty` (it re-wraps the compact description), `font-weight`
  inheritance, margins reset.
- **Scroll area**: Ark's `thumb` subtracts its own margins from travel, Radix
  does not, so the 4px inset is `position: relative; top|left: 4px` rather than
  a margin; `-translate-x-0.5` is the individual `translate` property (Tailwind
  v4), which composes with Ark's inline `transform`. The content sizer is
  `display: table; min-width: 100%` (Ark's `min-width: fit-content` would stop
  text from wrapping). Axes without overflow render no track (FF keeps a
  transparent one that eats clicks on the edge). The viewport is focusable and
  paints an inset focus ring so keyboard users can scroll it; FF's is not.
- **Reference page quirks the fixtures mirror**: FF reserves the scrollbar
  gutter (`scrollbar-gutter: stable`, thin scrollbars: the stage is 11px
  narrower than the viewport), so `?fixture` on the Glaze side does the same;
  explicit dark is the `dark` class, which FF's
  provider only sets for a user-chosen theme (the fixture puts it on `<body>`,
  the provider owns `<html>`).
- The reference app lives **outside the Glaze checkout**
  (`~/.cache/glaze/fluid-reference/<rev>`, see fluid-sync):
  a bundler rooted inside `.scratch/` or a worktree picks the main checkout
  (`.agents/worktrees` holds hundreds of thousands of files) as its watch root, and a dev
  server there recompiles on every edit anywhere in it.
- **The Radix flavor's scroll thumb is invisible upstream.** It sets `width:
  var(--radix-scroll-area-thumb-width)` inline, a variable only a horizontal
  track defines; on a vertical track the width computes to auto (0px in the flex
  track), and the horizontal thumb's height likewise. FF's recipe means 4px, 6px
  under the track's own hover, so the reference fixture states those through the
  missing variables (the Base UI flavor, which the docs site uses, sizes it by
  class).

| Symptom                                                                                                | Cause                                                                                              | Fix                                                                                          |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Translucent scrim 1 quantum off over the page (dark: 4 vs 5), a contained dialog's shadow edge 1-2 off | FF fades with WAAPI opacity, which gives the part a compositing layer; a JS-driven fade never does | Animate opacity on the element (`animate(element, { opacity })`), not through a motion value |
| Dialog stage frames shifted 5px                                                                        | FF's scrollbar gutter narrows the fixed stage                                                      | Glaze fixture root: `scrollbar-gutter: stable`, `scrollbar-width: thin`                      |
| Menu opened in a dialog paints under it                                                                | Zag copies the _content's_ z-index to the positioner; the layer sat on the positioner              | `zIndex: 50` on the Dropdown content                                                         |
| Text wraps one word earlier in the reference                                                           | FF `p { text-wrap: pretty }`, `h2 { text-wrap: balance }`                                          | `textWrap` in the title/description recipe                                                   |
| `ContextNotFoundError` for an optional context                                                         | Solid 2 `createContext<T>()` throws without a provider                                             | A sentinel default (`0` for the surface level)                                               |

## Recorded differences (Phase 2: dialog, mobile drawer, scroll area)

- **Mount frame.** FF mounts a modal on the click's frame or the next one (React
  effect against the timer; the reference alternates between runs: scrim opacity
  0 or 0.1165 at 16ms), Glaze always mounts in the click's frame. Under the
  clock the Glaze sequence is 0.1165, 0.3356, 0.5487, 0.7169, ... and FF's is
  the same sequence either aligned or one frame late (trace: scrim, panel
  opacity and scale equal to four decimals). Timelines align on the first
  faded frame (`firstFade` in the scenes); the first faded frame itself
  rasterizes a ~10% scrim whose repeats differ by up to 3 levels on both sides,
  so it is aligned on, not captured.
- **Exit.** The value sequences are equal frame for frame (0.8396, 0.6915,
  0.5545, ...). FF unmounts the parts the frame after the tween ends; Ark waits
  for the presence sentinel (exit + 40ms), which is invisible at opacity 0.
- **Focus after Escape.** Ark returns focus to the trigger at close (its keyboard
  ring shows during the exit); Radix keeps it on the dialog's first button until
  the exiting content unmounts. The scenes close with a click.
- **Outside press.** Ark dismisses one frame after the press (Zag defers it to a
  timer); Radix on the press. Same sequence shifted by 16ms (trace).
- **Pointer during the exit.** Radix keeps the scrim and panel hit-testable
  through the exit (a press is swallowed, hover persists below); Ark's closed
  parts are `pointer-events: none`, so a press reaches the trigger and reopens
  the dialog, from the current values on the same spring.
- **Scroll thumb press.** Radix's drag offset ignores the thumb's 4px margin, so
  pressing the thumb moves it (scrollTop 300 → 329, thumb y +4px); Ark's does
  not move it (trace), so the press and drag frames are not compared. Thumb
  length and position through scrolling, the reveal on hover and scroll, the
  600ms linger and the hover widening are pixel-equal.
- **Tab stop.** FF's viewport is not focusable; Glaze's is, with an inset ring,
  so a keyboard can scroll it.
- **`useTouchPrimary`.** The touch branch is native overflow on both; it is only
  covered by e2e emulation, not by pixels.

## Drawer duplicates removed

The beUI `Drawer` (left or right) and `BottomSheet` of `solid/overlays` and `react/overlays` are
deleted; `drawer` (this mobile drawer) is the drawer primitive. A bottom sheet (snap points,
drag to dismiss) has no FF counterpart yet and is not provided.
