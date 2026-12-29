---
type: Reference
title: Fluid port: thinking indicator
status: active
description: >
  The ThinkingIndicator primitive: FF's morphing glyph and cycling label, positioned as
  general loading text, replacing the beUI ThinkingShimmer.
when: >
  Changing solid/thinking-indicator or the agent working status.
generated: { by: claude-code/claude-sonnet-5-5, at: 2026-10-06T12:00:00+08:00 }
---

Source: `registry/default/thinking-indicator.tsx`, its docs page and `shimmer-text` in
`app/globals.css` (pinned revision in `verification/fluid/upstream.json`).

- One attachment per moving part (`src/motion/fluid/thinking-indicator.ts`), shared by both
  bindings: the glyph path morphs circle, infinity, circle, infinity, circle over 6s with
  each quarter eased in-out (framer's per-keyframe ease; the points are interpolated by
  hand, so no `d` animation support is needed); the words roll on a timer, each a span in
  one grid cell, entrance 0.24s and exit 0.16s on FF's `[0.4, 0, 0.2, 1]` tween. The first
  word is written, not animated.
- Reduced motion drops the glyph morph and the cycling: a static infinity and the first word
  (FF's own rule). The shimmer sweep is CSS and stays, as in FF.
- The words container is empty in the markup and filled by the attachment; the server HTML
  carries the invisible width-reserving copy and the screen-reader text, not a first word.
- Glyph box is a size token (`size.thinkingGlyph`, 20px, compact 18px), the label is
  `size.body` (13px, compact 12px); `size` pins the density like the other ports.
- The shimmer colors are FF's `light-dark()` pairs, driven by the theme's `color-scheme`.

Glaze additions, so the primitive serves any pending text and not only an agent's reply:
`words` (default FF's four), `interval` (default 4000ms), `label` (the one screen-reader
announcement; a single word announces itself, otherwise `Thinking…`), `styles` on the root.
FF has no `words`: the Compare reference cases cover `showIcon` and `size`; the Glaze-only
stories (Sizes, Page loading, Static label) show the additions.

The beUI `ThinkingShimmer` (shimmer text with a `duration`) is gone: the agent activity
status and the chat previews render `ThinkingIndicator` with `words={[label]}` and
`showIcon={false}`; `activeLabel` and the working-status label are strings now. `AgentProgress`
(a timed 3x3 grid with an elapsed counter) and `ReasoningText` (cascade, swap and scramble
phrase transitions with an ASCII spinner) stay: neither exists in FF. `ReasoningText` overlaps
the cycling label in purpose but not in look or API.
