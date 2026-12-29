---
type: Reference
title: Fluid port: thinking steps
status: active
description: >
  The ThinkingSteps primitive: FF's chain-of-thought display built on Glaze's Collapsible,
  with its measured-height motion in one attachment module.
when: >
  Changing solid/thinking-steps or converging them with the beUI AgentActivity feed.
generated: { by: claude-code/claude-sonnet-5-5, at: 2026-10-06T14:00:00+08:00 }
---

Source: `registry/radix/thinking-steps.tsx`, its docs page and `shimmer-text` in
`app/globals.css` (pinned revision in `verification/fluid/upstream.json`).

- Parts and names are FF's: `ThinkingSteps`, `ThinkingStepsHeader`, `ThinkingStepsContent`,
  `ThinkingStep`, `ThinkingStepDetails`, `ThinkingStepSources`, `ThinkingStepSource`,
  `ThinkingStepImage`, plus `StepStatus`. `defaultOpen` is `true`; `onOpenChange` takes a boolean.
- The disclosure is `Collapsible` (`highlight="none"`): its row, hover fill, chevron turn and
  `aria-expanded` are the Collapsible's, as that component was ported from this very trigger.
  ThinkingSteps adds the dual-layer label (an invisible semibold copy reserves the width; the
  visible text takes the weight when open) and the panel.
- The panel is not the Collapsible's: FF's `CollapsePanel` springs height only (`moderate`, bounce 0,
  both directions, no opacity), so `attachThinkingPanel` in `src/motion/fluid/thinking-steps.ts`
  does the same, to the inner element's measured `offsetHeight` (never `auto`). A panel that mounts
  open lands on its first pixel height without a spring; a closed one is `hidden` once its exit ends.
- A step opens its own space on the `slow` spring to its measured height and fades its body in after
  `delay` (0.24s easeOut). `pending` renders nothing, so a streamed list grows one step at a time.
  Sources scale in (0.85) and unblur on `moderate`; an image fades over 0.2s while it unblurs.
  Elements that animate in start transparent in CSS, so the first frame never flashes.
- Reduced motion lands every height and fade without a spring.
- The shimmer is FF's `shimmer-text` (`light-dark()` pair, 1.5s sweep), duplicated from the
  ThinkingIndicator styles on purpose so the two ports stay independent.
- `icon` is a glyph component (Glaze convention), not FF's `IconName`; `showIcon={false}` swaps it
  for the 6px dot. Step glyph size is the control icon minus 2px (FF 14px, compact 12px).
- The header's chevron sits inside the Collapsible's label cell (gap 8), so a 2px margin restores
  FF's 10px (`gap-2.5`); the details row's 6px (`gap-1.5`) takes -2px.

Stories mirror the docs page (no playground, no API section): Basic, Minimal, Streaming, Streaming
Text, With Images, Full Example. The streaming demos always play from mount (FF's page starts them
when they scroll into view and has a play/pause button, not reproduced); the `/og.png` of the image
demos is a shared data URI on both sides.

Overlap with beUI: `AgentActivity` (`patterns/agents/agent-activity.tsx`) is a data-driven
feed of `step`, `text`, `search`, `tool` and `trace` items. ThinkingSteps covers its `step` kind (icon,
label, description, active/complete status, connector) and the `search` kind's sources
(`ThinkingStepSources`). `text`, `tool` and `trace` have no FF counterpart. The feed stays; converge
them when the Chat UI module is designed.
