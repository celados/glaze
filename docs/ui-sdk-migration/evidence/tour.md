---
title: Tour restoration evidence
summary: The restored Tour pattern (patterns/blocks/tour) next to the deleted Fluid/Tour stories at 0b602f58^, story by story, light and dark, with every visible difference explained.
---

# Tour: restored against 0b602f58^

Fluid Functionalism has no tour, so there is no FF oracle. The acceptance is the old Storybook
(`0b602f58^`, built static) against the new stories, at 1100×760, device scale 2, light and dark.
Screenshots are under `.scratch/tour-evidence/old/` and `.scratch/sb/shots/patterns-blocks-tour--*`
(not committed). Old ids `fluid-tour--*`, new ids `patterns-blocks-tour--*`.

Measured on the old build (target step): the cut-out is the target plus 10px on every side with a
4px radius (Zag's `spotlightOffset` and `spotlightRadius`, which overrode the stylesheet's 8px),
and the card is 320px wide, 10px off the cut-out, centered on it (`bottom`) or end-aligned
(`bottom-end`). The new build reproduces each value (asserted in `tests/storybook/tour.spec.ts`).

| Story       | Old → new                                   | Visible differences                                                                                                                                                                                                                                                                     |
| ----------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Default     | `fluid-tour--default` → `--default`         | Only the stage: the old review stage pinned the scene top left, the patterns' preview stage centers it (intended, the pattern stories' stage). Buttons identical.                                                                                                                       |
| Dialog step | `fluid-tour--dialog-step` → `--dialog-step` | None in the card: same 320×140 panel, surface, radius, type, ✕ ring, dots, Skip and Next, centered over the scrim. Stage placement as above.                                                                                                                                            |
| Target step | `fluid-tour--target-step` → `--target-step` | None in the card, the cut-out or the hairline (same geometry, radius and colors, light and dark). Stage placement as above.                                                                                                                                                             |
| Last step   | `fluid-tour--last-step` → `--last-step`     | None: the Share card end-aligned to the cut-out, `3 of 3`, Back and Finish. Stage placement as above.                                                                                                                                                                                   |
| Controls    | `fluid-tour--controls` → `--controls`       | The status readout is the stories' `Readout` receipt ("Tour idle", label and value) instead of a bare "Tour: idle" line (intended, story convention). The demo controls are Glaze `Button`s instead of native buttons with `button()` classes: the same look. Stage placement as above. |

Behavior changes, all intended (UI SDK's model, or a fix):

- The card's role is `dialog` (UI SDK Popover and Dialog), not Zag's `alertdialog`. The actions
  are named by their visible text (Next, Back, Skip, Finish) instead of Zag's hidden "next step" /
  "previous step"; the ✕ is "Close tour".
- A target that leaves the page while its step shows ends the tour as `not-found` (the old Escape
  scenario removed the target and then pressed Escape; now the tour has already ended, and the
  spec asserts that nothing is left inert). So does a target that draws nothing, when its step
  opens or while it shows: still in the page but `hidden`, `display: none`, `visibility: hidden`
  or 0×0 (`checkVisibility()` and the rect, checked every frame with the cut-out). Before, the
  tour stayed `started` and the card fell to the window's top left.
- Before the modal locks scrolling, the target is scrolled into view: centered when the window
  cuts it, else `nearest` into every scroll container that clips it (a target clipped by a
  scroll container but inside the window was skipped before, and the cut-out ringed empty space).
- `start({ returnFocus })` takes the element focus returns to; the stories and site examples pass
  the clicked button (`event.currentTarget`). Safari does not focus a clicked button, so reading
  `document.activeElement` at start returned focus to whatever had it before. Without the option
  (a start from script) it still falls back to `activeElement`. `start(id)` became
  `start({ step })`.
- The scrim is in the top layer only during a session: the tour shows it when it starts (before
  the first card opens, so every card sits above it), sets `data-open` after it renders (so the
  fade-in has a start), and hides it once the fade-out's animations finish. It no longer matches
  `:popover-open` after the tour ends.
- The scrim is a manual popover in the top layer, below the cards opened after it. The old one sat
  at `z-index: 50` in the page, so a positioned frame in another stacking context painted over it
  (the docs site's example frame did, found while checking the site page); fixed.
- Between two target steps the same Popover stays open and moves to the next anchor, with the
  next step's words at once; between a dialog step and a target step one card exits while the
  next enters. The old Zag content was one element repositioned. Each card keeps the step it last
  showed until its exit ends (a memo per card, a few lines), so the hand-off reads as two cards:
  the fading Welcome card keeps its words while Create enters, and a closed card fades out with
  its own title instead of a blank one. This was chosen over snapping the exit because it was
  cheap and keeps the motion the cards already had.
- The page under the tour is inert (UI SDK's `modal`), which is what Zag's `preventInteraction`
  did for the target and the page.
