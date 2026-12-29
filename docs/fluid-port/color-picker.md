---
type: Reference
title: Fluid port: color picker
status: active
description: >
  Color picker port notes (Phase 2, B3).
when: >
  Re-porting, reviewing or syncing this component, or adding a recorded difference or Glaze addition for it.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T12:00:00+08:00 }
---

# Color picker

Replaces the Ark-compound `ColorPicker` (`ColorPicker.Root`, `.Area`, ...). The compound stays available
unstyled as `@celados/glaze/headless/color-picker`. Public path unchanged, API replaced:
`ColorPicker`, `ColorPickerPopover`, `ColorSwatch`, `ColorTile`, `ColorPickerPortalContainer`, `parseColor`,
`buildParsed`. Glaze additions: `name` (a hidden input submits the value in the current format), the rails'
`aria-label` reaches their thumbs (FF's lands on a role-less span, so its Hue and Alpha thumbs are
unnamed). Not covered by FF, and not added: an HSB format, composing the parts. The headless
layer is for those.

**Disabled** (Glaze addition, #30): `disabled` on `ColorPicker`, `ColorPickerPopover` and
`ColorSwatch`, on FF Button's convention ([fluid-port](../fluid-port.md#disabled)). The panel dims
to 50% once and drops pointer input; the square (`aria-disabled`, out of the tab order), the
rails (Ark's disabled slider, not dimmed again), the format trigger, the eyedropper, the channel
fields and the swatches are disabled; a `name` submits nothing, like a disabled form control. The
popover's trigger is a disabled button and its remove control leaves the tab order. Stories
`Disabled` and `PopoverDisabled`; e2e `tests/storybook/color-picker.spec.ts`.

- **Base UI primitives, one by one.** Menu → Ark Menu with `attachFluidMenu`; Popover → Ark Popover with
  `src/motion/fluid/popup.ts`; NumberField → a scrub/draft field of its own; Tooltip → the Glaze Tooltip
  (`delayDuration` 300). Base UI positions with `position: absolute`; the fixed strategy the Radix parts use
  shifts the translucent shadow by 1-3 quanta, so these popups use `absolute`.
- **The popover mounts its panel while open.** A track measured while hidden placed the rails' thumbs at zero
  width and sprung them in; the panel exists from the click to the end of the exit, like FF's portal.
- **Mount frame.** FF's Base UI menu and popover mount one frame after the click (React effect), Glaze in
  the click's frame. Timelines count their frames from the mount (`afterMount` in the scenes); counted
  that way every value is equal. The trace (format menu, opacity of the popup at +0, 16, 32, 48ms after the
  click): FF absent, 0, 0.5509, 0.8832; Glaze 0, 0.5509, 0.8832, 0.9743 (the same sequence one frame early).
- **Exit.** FF writes an exit tween, but its pinned Base UI unmounts the menu and the popover at the close
  (the deferred unmount through `actionsRef` is not honored): the popup is gone from the DOM 16ms after
  Escape, so the tween never paints. Glaze plays it (`fast` for the menu, `moderate` for the popover), so
  the close frames are not compared. Trace: FF menu present at +0, removed at +16ms; Glaze opacity 0.599,
  0.280, 0.062, then hidden at +64ms.
- **Escape reverts a draft.** FF's text field sets its draft and blurs in one handler, and the blur reads the
  pre-update draft: Escape commits what was typed. Glaze reverts, as the code states. The numeric field's
  Escape listens on the window in the capture phase: an open tooltip (it opens on keyboard focus) stops
  Escape at the document, where Radix's lets it through. An invalid hex stays in the field until the next edit,
  as FF.
- **Scrubbing** is Glaze's own gesture (pointer lock where the browser grants it, client deltas otherwise,
  one step per pixel after a 3px dead zone, the ↔ cursor drawn in a portal while locked). It is covered by
  e2e (`semantics-color.ts`), not by pixels: the cursor only exists under pointer lock.
- **Rails press.** The value bubble that fades in over the thumb on a press differs by one 8-bit level on
  `fluid-color-picker-rails-motion` `hue-16` and `hue-48` (light 543 and 435 pixels, dark 665 and 239; 14 pixels of
  the first up to 32 levels at the bubble's edge row; every frame from 64ms on is equal): the bubble is the
  Slider's translucent layer mid-fade, the same raster-edge class as the Slider receipts.
- **Eyedropper** is detected after mount (`window.EyeDropper`); the button never renders elsewhere.

| Symptom                                                                 | Cause                                                                                                                                                                                        | Fix                                                                                                                     |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| A dynamic StyleX value (a color, a gradient) never paints               | `stylex.attrs()` kebab-cases the custom property a dynamic style sets: `--x-backgroundColor` in the rule, `--x-background-color` inline; the `background` shorthand cannot be dynamic at all | Single-word properties (`left`, `top`) or a custom property of your own (`'--cp-fill': value`) that a static rule reads |
| `ContextNotFoundError` for a Tooltip outside a provider                 | Solid 2 `createContext<T>()` throws without a provider                                                                                                                                       | `createContext<T \| null>(null)`: the Tooltip keeps a private delay gate                                                |
| An open effect re-runs on every highlight, resetting its seed           | The behavior layer's `api()` object is new on each change; an effect computing `api().open` re-runs                                                                                          | Read it through `createMemo` and put the effect on the memo                                                             |
| Escape never reaches the focused field                                  | Zag's tooltip stops Escape at the document in the capture phase while it is open                                                                                                             | Listen on the window in the capture phase (`trackEscape`)                                                               |
| A field's blur commits what Escape meant to discard                     | A signal write is not visible until the flush, so the blur handler reads the old draft                                                                                                       | Mirror the draft in a plain variable, or set a `cancelled` flag before blurring                                         |
| Rails' thumbs spring in from the left when a popover opens              | The panel was mounted hidden: the track measured zero width                                                                                                                                  | Mount the panel with the popup (`<Show when={present()}>`)                                                              |
| Translucent shadow of a Base UI popup 1-3 quanta off                    | Base UI positions with `absolute`; the fixed strategy composites the shadow differently                                                                                                      | `positioning: { strategy: 'absolute' }` for ports of Base UI parts                                                      |
| A `stylex.when.ancestor` call outside `stylex.create` throws at runtime | The compiler only rewrites it inside a style object                                                                                                                                          | Write it inline in the namespace                                                                                        |
| Selection highlight of a focused text input has square left corners     | FF's base layer gives a focused element the shape radius, clipping the selection                                                                                                             | `:focus-visible { borderRadius: shape.input }` on the input                                                             |

# Sync 2026-11-09 (3699f84 to 2bfb830)

- **Swatch strip.** 36px cells tile with no gap under one fluid hover (`createFluidHover`, axis `xy`);
  a swatch may be `{ color, label }` (`ColorSwatchItem`), its name shown in a Tooltip (300ms for the
  first, the next at once; not interactive, so crossing toward a name never holds off the swatches
  in its path) and naming the button. The selected cell fills a foreground band 2px in, as a Calendar
  range end; the hover fill is the Calendar day's (a surface 3px in with a same-color 1px spread, which
  collapses on press as it steps to the active token). On the selected swatch the band itself answers:
  80% under the pointer, 1px thinner pressed. `ColorSwatch` (the standalone part) keeps its ring.
- **Popover.** The panel runs on the `fast` tier (it was `moderate`) and grows from the corner of its real
  side (`origin: 'side-start'` in `src/motion/fluid/popup.ts`: top left below, bottom left above); the format
  menu already followed `data-side` through `attachFluidMenu`.
- **`triggerShowRemove`.** The trigger is a field of two segments under one fluid hover (the open segment and
  the X, a real button), like DatePicker's; the border moves to the wrapper and the panel anchors to the
  field. The remove control is now `disabled` natively (the old span was `aria-disabled`).
- Skipped: the sharp-shape radii of the thumb ring (sharp shape is ported with the shape work).

# Redraw 2026-11-28 (FF 1f71664 on UI SDK)

The styled layer follows FF's panel again: the format menu (`formats`, `defaultFormat`,
`onFormatChange`, re-emitting the color), the alpha percent, FF's swatch strip, the field
trigger and a bare swatch trigger (`ColorPickerPopover`, a sheet on small touch screens), and
`colorSwatch()` for preset buttons. Thumbs are rounded squares (FF's sharp look, on request)
rather than FF's round ones under the rounded shape. What stays different and why:
[component record](../ui-sdk-migration/components/color-picker.md#gaps).
