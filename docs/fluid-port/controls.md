---
type: Reference
title: 'Fluid port: segment group, toggle, toggle group, collapsible, steps, toast'
status: active
description: >
  How the controls, which Fluid Functionalism has no
  component for, derive their look from FF parts, and the differences a
  reviewer will see next to those parts.
when: >
  Re-porting, reviewing or restyling one of these six controls, or adding a
  Glaze addition or recorded difference for it.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T18:00:00+08:00 }
---

# Derivation

FF has none of these six Ark components. Each is built from the FF part it is
closest to; the review fixture renders that part next to it
(`verification/fluid/reference/cases-controls.tsx`, Storybook `Fluid/*`).

| Ark slot             | Derived from (FF)                                                   | How                                                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| segment-group        | `registry/radix/tabs.tsx`                                           | Same track, raised pill, hover pill and ring, drawn by `attachFluidTabs` on the radio labels (`itemSelector`, `isSelected`, `keys: 'radio'`). A segment group is one control choosing a value, the segmented track of FF Tabs as pinned at 3699f84; upstream f4867a5 removed that segmented Tabs (TabsSubtle became Tabs), so the segment group is now Glaze-owned and Tabs is the row of standalone pills for navigation. |
| toggle, toggle-group | `registry/radix/button.tsx`                                         | The Button DOM and recipe (`src/components/internal/press.tsx`); "on" is the Button's forced-active state (`active`), as FF uses it for a trigger whose menu is open. Items sit 4px apart.                                                                                                                                                                                                                                 |
| collapsible          | `registry/radix/thinking-steps.tsx` (`TriggerRow`, `CollapsePanel`) | FF's own Radix-Collapsible disclosure: `w-fit` row, hover fill, chevron turning 90° on `fast`, muted panel text. The panel runs the accordion's height/opacity attachment (`attachFluidAccordionContent`), which hides a closed panel after its exit.                                                                                                                                                                      |
| steps                | accordion trigger row, Button fills, ThinkingSteps connector        | Rows hover like accordion triggers; the disc is a tertiary ring when incomplete, a foreground ring when current and primary's ink when complete; the connector is the 1px hairline; Prev/Next are Buttons (tertiary, primary). No FF counterpart to compare.                                                                                                                                                               |
| toast                | `registry/default/banner.tsx`                                       | Each toast is a Banner (glyph, title, description, compact secondary action, dismiss) on the popover surface (`layer.popover`, `shadow3`); `contrast: 'high'` adds the banner wash. Appear and leave use the banner's springs (`resolveBannerMotion`); stacking, swipe and presence stay beUI's.                                                                                                                           |

# Recorded differences

- **Segment group: Ark items are labels around radios.** Arrow keys follow native
  radio order (Left/Up back, Right/Down on, wrapping), not Radix tabs' Home/End.
  `Label` renders inside the track as a caption row; FF Tabs has no label.
- **Segment group `Indicator` is optional.** The root draws the pill; the part
  only carries `styles`/`class` onto it.
- **Toggle `secondary` has no visible "on" state.** FF's secondary forced-active
  fill equals its rest fill (`tint`), so a secondary toggle cannot show it is
  pressed. Use `ghost` (default) or `tertiary`.
- **Pressed ghost toggles keep the muted text color.** FF's forced-active ghost
  changes only the fill.
- **Collapsible label keeps its weight.** FF bolds the open label through a ghost
  copy of the label; Glaze triggers take arbitrary children (the `Indicator`
  among them), so the label only lights from muted to foreground.
- **Collapsible panel springs on `fast` with opacity.** ThinkingSteps' panel runs
  height only on `moderate` with no bounce; Glaze uses the accordion panel motion
  (#46). Visible as a slightly quicker open in the Compare pane.
- **Collapsible `Indicator` turns 90° by default** (FF's chevron-right); pass
  `rotate={180}` for a chevron-down glyph.
- **Toast motion keeps no blur.** beUI's enter blur is dropped; FF banners do not
  blur.
