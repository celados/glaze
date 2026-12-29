---
type: Reference
title: 'Fluid port: rating group, angle slider, editable, fieldset (reorg wave 3)'
status: active
description: >
  The remaining input primitives. FF has none of
  them; each is assembled from FF parts. Records which FF part each look and
  motion comes from, the behavior choices on top of Ark, and the old
  components they replaced.
when: >
  Reviewing, re-porting or extending RatingGroup, AngleSlider, Editable or
  Fieldset, or deciding how a control inherits a Fieldset's disabled state.
generated: { by: claude-code/claude-opus-5-5, at: 2026-10-04T23:30:00+08:00 }
---

# Sources and replacements

| Module (Ark slot) | FF parts it is built from                                                                                                                                                                                                                    | Replaced                           |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `rating-group`    | Ghost icon cells (`size.control`, item radius) under FF Tabs' x-axis fluid hover (`registry/radix/tabs-subtle.tsx`); the unchecked checkbox square's 1.5px outline (`registry/radix/checkbox-group.tsx`); the slider's lighter hover preview | GPT `RatingGroup` compound (Solid) |
| `angle-slider`    | The slider's compact engine (`registry/radix/slider.tsx`): pill track as an 18px band, `selected/50` fill, 16px white knob in a 20px box, 24px focus ring, step dots, accent/40 hover preview, value display                                 | GPT `AngleSlider` compound (Solid) |
| `editable`        | The field frame (`src/components/internal/field-frame.tsx`, FF InputField) and its glyph buttons (FF combobox clear)                                                                                                                         | GPT `Editable` compound (Solid)    |
| `fieldset`        | FF's frameless fields: the label's size and inset for the legend, the field's helper and animated error rows, FieldGroup's 12px rhythm                                                                                                       | GPT `Fieldset` compound (Solid)    |

All four are composed components with Ark-style names, like `Field` and the wave 2
inputs: label, description and the like are props. The Ark compound parts stay
available unstyled under `@celados/glaze/headless/<slot>`.

Review states are stories on the review stage (`stories/fluid/{rating-group,angle-slider,editable,fieldset}.stories.tsx`
over `inputStory`), each with `Reference*` stories pointing Compare at the FF parts
above. Semantic e2e: `tests/storybook/{rating-group,angle-slider,editable,fieldset}.spec.ts`.

# Design derivations

- **Rating paint.** Three states: unlit (the checkbox's `border` outline, darkening
  to `borderStrong` while the row is hovered, as the checkbox square does), lit
  (`foreground`, the checked ink), and the hover preview of stars a click would add
  (`mutedForeground`). A half rating clips a lit star over the left half of an
  unlit one. Colors fade on FF's 80ms.
- **Rating hover.** One `colors.hover` highlight springs between the cells on the
  `fast` tier (`src/motion/fluid/rating.ts`); read-only and disabled rows show none.
- **Dial geometry.** FF hard-codes the slider's metrics, so the dial does too: 128px,
  the band 18px inside a 1px inset, the knob riding the band's center line. The knob
  is Ark's thumb, a full-size rotated layer that ignores the pointer except over the
  knob: a press on the knob grabs it where it is, a press elsewhere jumps to that
  angle (Ark's own pointer rule).
- **Dial motion.** FF's thumb rules (`src/motion/fluid/angle-slider.ts`): a press
  springs the knob to the pressed angle on `moderate`, the drag that follows is
  written frame by frame, keys and programmatic changes spring on `moderate`. The
  visual angle travels the short way round (350° → 10° passes 0°). Reduced motion
  jumps.
- **Dial fill.** The slider's fill from 0° round to the knob. It reads as a rotation
  amount; a compass-like use can hide it with `styles`.
- **Editable states are field states.** At rest the preview is text in the frameless
  box; the nearest-pointer fill and ring invite a click; editing lifts the box like a
  focused field. Edit, Save and Cancel are the field's glyph buttons in the trailing
  slot (`controls={false}` drops them).
- **Fieldset is frameless.** No border or panel: FF's fields have none at rest. The
  legend is the field label's size and inset in foreground semibold, the description
  the field's helper, the error the field's animated message row. An invalid
  fieldset reddens its legend, as an invalid field reddens its label.

# Disabled inheritance

A disabled Fieldset disables the native controls inside (`<fieldset disabled>`) and,
through its context, every Glaze composed control: `Field`, the wave 2 inputs and
the four above read it with `useInheritedDisabled` (the machines only read Ark
Field's context). Each control dims itself; the fieldset dims only its own legend
and description, so nothing dims twice. The `Disabled` story toggles it over every
composed input.

# Behavior choices on top of Ark

- **The dial's focus ring is for keyboard focus only**, as FF's thumb. Ark focuses
  the thumb a frame after a press, which Chrome counts as keyboard focus; the
  attachment shows the ring on focus only when no press preceded it (or a key was
  pressed since), and on any key on the thumb.
- **`onValueChangeEnd` after a key step reports the new value.** Ark reports it from
  the value before the step lands; the binding passes the last value Ark reported.
- **Rating keys:** arrows move the rating, Home and End go to 1 and the count; the
  checked star is the only tab stop (Ark's radio group).
- **Editable names.** Ark's `edit` translation names both the preview and the edit
  button; the binding sets it to `Edit <label>`, the input's name to the label, and
  Save and Cancel for the other buttons.
