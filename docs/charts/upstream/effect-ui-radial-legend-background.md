---
type: Proposal
title: Effect UI legend combines conflicting background utilities
status: draft
description: Radial legend focus exposes a transparent background overriding the intended selected surface.
---

# Evidence

`Poggen/fluid-effect-ui@faa9e205` renders both `bg-transparent` and
`[background-color:var(--legend-muted)]` on the focused legend button. In the pinned
Tailwind build, the computed background remains `rgba(0, 0, 0, 0)` even though the
muted token is present. The radial dark-theme oracle exposes the whole missing surface.

# Correction

Choose exactly one background utility from `context.isHovered`. This preserves the
existing API, recipe and inactive appearance while allowing the intended hover surface
to render. The committed [patch](../../../verification/charts/oracle/effect-reference/patches/radial-legend-background.patch)
is verified byte-for-byte by `effect-ui.mjs`; it changes no Glaze shared component.
No upstream issue has been sent.
