---
type: Reference
title: Fluid port: accordion
status: active
description: >
  Recorded differences of the Accordion port (Phase 2).
when: >
  Re-porting, reviewing or syncing this component, or adding a recorded difference or Glaze addition for it.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T12:00:00+08:00 }
---

# Recorded differences (Phase 2: Accordion)

Run: `compare:render:fluid` Solid Explorer, scenes `fluid-accordion*` (see the #30 Phase 2
A2 PR for the receipt). The React fixture has no accordion; those scenes declare
`bindings: ['solid']` and are skipped on `fluid.html`.

- Reduced motion, open tint: FF measures the open items' rects from a motion
  `onUpdate`, which an instant (reduced-motion) height does not follow, so after a
  toggle the tint stays at the trigger row's height (and other open items keep their
  old position). Glaze measures after the style write and tints the whole item. Static
  frames that toggle under reduced motion (`fluid-accordion-single/open-what`,
  `fluid-accordion-multiple/open-how`) therefore differ by design; the same states are
  pixel-equal in the timeline scenes (normal motion).
- Exit tween clock: the fading tint's tween starts about 0.2ms later in FF than in
  Glaze (which starts it in the input's own microtask): sampled opacities 0.554043 vs
  0.552190 at +16ms, i.e. 15.79ms vs 16.01ms elapsed. While the old tint overlaps text
  the blend differs by one 8-bit level on a few hundred glyph pixels
  (`fluid-accordion-open/open-96`, both themes); every other frame of the scene, and the
  same exit in the other scenes, is pixel-equal.
- Reference instability: FF's timeline frames of a closing item sometimes differed
  between repeats (React flush racing the clock) when stepped several frames at once;
  the scenes step one frame at a time and every step is settled first, which removes it.
- The non-collapsible single accordion: Radix marks the open trigger `aria-disabled`;
  Ark does not (the trigger still ignores the click). Scenes click by position.
- FF gives a disabled row no styling; Glaze matches (the disabled trigger is a
  disabled button but looks like the others).
- The default chevron is Sigil's `IconChevronRight`. Since Sigil 0.5 its stroke
  attributes sit on the `<svg>`, so the 1.5 → 2 stroke cue on hover works with the
  default icon too (earlier output pinned them on an inner `<g>`; resolved).
