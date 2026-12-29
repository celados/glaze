---
type: Reference
title: AI visual effects
description: Thinking Orb, Border Beam and Image Reveal contracts and their Generation Preview composition.
---

# Components

| Component    | Pattern                          | Purpose                                            |
| ------------ | -------------------------------- | -------------------------------------------------- |
| Thinking Orb | `patterns/effects/thinking-orb/` | Nine agent activity states at 20, 32 or 64px.      |
| Border Beam  | `patterns/effects/border-beam/`  | Layered, moving colored light around content.      |
| Image Reveal | `patterns/effects/image-reveal/` | A generating mosaic that reveals a supplied image. |

They are [patterns](../README.md#patterns): copy the folder into the app.
All accept `styles` for StyleX composition. Source and MIT notice are linked in [provenance](provenance.md#librariesdev-visual-effects).

# Generation Preview

This Explorer composition combines an inline Thinking Orb, a Border Beam around the pending
surface and Image Reveal. Application state supplies `src`; omitting it shows generation.
It does not call a model, fetch job progress or decide when a result is ready.

```tsx
// The copied patterns, wherever the app keeps them.
import { ThinkingOrb } from './patterns/thinking-orb'
import { BorderBeam } from './patterns/border-beam'
import { ImageReveal } from './patterns/image-reveal'

<ThinkingOrb state="composing" size={20} label="Composing image" />
<BorderBeam active={!imageUrl}>
  <ImageReveal src={imageUrl} alt="A mountain landscape" preset="organic" />
</BorderBeam>
```

# Behavior

`ThinkingOrb.state` accepts working, searching, solving, listening, connecting, weaving,
composing, breathing and shaping. `paused` freezes its clock; `speed` multiplies the tuned
speed. `decorative` hides a redundant indicator from assistive technology; otherwise use
`label` to describe its meaning. Reduced motion paints one frame. Hidden/offscreen orbs stop.

`BorderBeam.variant` accepts rotate (default), compact, line, pulse-inner and pulse-outside.
`tone` defaults to colorful; mono, ocean, sunset, forest, candy, ice and gold select upstream
palettes. The synthetic 0.1.0 accent option is removed. `active={false}` hides the light;
`paused` freezes it. Reduced motion keeps a still visible glow; offscreen effects stop.
`duration` is seconds (rotate/compact 1.96, line 3.1, pulse 2.3); `strength` defaults to 1 and
is clamped to 0–1. `radius` follows the first child's computed radius, falling back to 16px
(32px for compact). Set it explicitly for percentage corners or custom geometry.
The wrapper never changes the wrapped control's semantics and its decorative layers ignore pointers.
Vanilla consumers can use `attachBorderBeam(element, options)` from `motion/border-beam`;
its returned `update` replaces options and `destroy` removes the sheet, bloom and observers.
The attachment appends its own decorative bloom; provide only the wrapped content.

`ImageReveal.preset` accepts organic (default), mechanic or sweep. `src` is a same-origin,
data or CORS-enabled image URL; `alt` is required. `loading` can keep generation visible
while the application retains an earlier URL. Changing `src` cancels the obsolete reveal.
`paused` freezes drawing. No source shows loading; a failed load shows “Image unavailable”
and calls `onError`. The square 16px surface can be resized with `styles`.
Reduced motion reveals the native image directly; unavailable WebGL also keeps the native
result. So does software WebGL (SwiftShader, llvmpipe, acceleration off): its shader would run
on the CPU and stall the main thread for tens of seconds. `data-image-renderer` on the root is
`webgl` or `static`. Finished images stop GPU work. The upstream renderer and Three.js are only in the
image module's import graph; Thinking Orb and Border Beam do not import them.

The existing `agents/image-generation` is a composed generation card with prompt/result
metadata. Image Reveal is the lower-level visual surface and does not replace that API.
