---
title: Editable restoration evidence
summary: The restored Editable pattern's stories next to the deleted library Editable's at 0b602f58^, light and dark, with every visible difference explained.
---

# Editable: restored stories against 0b602f58^

Editable was a library component on Ark/Zag's `editable` machine
(`src/components/editable.tsx` at `0b602f58^`). It is back as a pattern,
`patterns/blocks/editable/`, built from Glaze's `Field`, control frame
(`primitives/control-frame`, `stylex/control-frame`) and UI SDK's `Input` and
`Button` (through `FrameAction`); UI SDK has no Editable part, so the preview/edit
state is the pattern's own code. Fluid Functionalism has no page for it, so the
evidence is the old Storybook build (served read-only from
`old-0b602f58/storybook-static`) next to the new stories, both at 1100×760, 2×,
Playwright's Chrome for Testing, light and dark. Screenshots stay in
`.scratch/editable/` (`old-light.png`, `old-dark.png`, `new.png`,
`new.dark.png`), not committed.

Two differences hold for every story and are not repeated below:

- **The text and the trailing glyph sit 1px further in.** The old field box was
  drawn as a ring with no border; today's control frame is FF's real 1px border
  (`src/styles/control-frame.stylex.ts`), so the content box is 1px smaller on
  each side. Intended: the library's field box changed, the pattern uses it.
- **The readout is hidden test state.** The old stories printed their readout
  as page text ("Design studio · saved Design studio · reverted 0"); the story
  rules now keep `Readout` without a `label` hidden (stories/AGENTS.md). Intended.

| Old story (`fluid-editable--…`) | New story (`patterns-blocks-editable--…`) | Visible difference                                                                                                                                                                                                                                         |
| ------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| default                         | default                                   | None beyond the two above. The readout now counts saves and cancels (`onEditChange` reasons) instead of echoing Ark's commit and revert details.                                                                                                           |
| placeholder                     | placeholder                               | None.                                                                                                                                                                                                                                                      |
| double-click                    | double-click                              | None.                                                                                                                                                                                                                                                      |
| in-group                        | in-group                                  | None at rest. Gone without a visible trace: the old `index` prop that made a `FieldGroup` light the field nearest the pointer. Today's `FieldGroup` (UI SDK's) only stacks fields; each Editable lights on its own hover. Intended, a UI SDK model change. |
| invalid                         | invalid                                   | None.                                                                                                                                                                                                                                                      |
| read-only                       | read-only                                 | The pencil is dimmed to half and disabled. The old one looked live and did nothing. Intended: the control frame disables its actions while the control is read-only (`ControlFrame locked`).                                                               |
| disabled                        | disabled                                  | None.                                                                                                                                                                                                                                                      |
| root-provider                   | controlled                                | Same layout ("Edit from outside", then the field). Ark's `useEditable` + `EditableRootProvider` is gone; the story drives the `edit` and `value` props from outside, UI SDK's controlled-state model. The readout ("Draft") is hidden.                     |
| two-state-placeholder           | two-state-placeholder                     | The readout ("none") is hidden.                                                                                                                                                                                                                            |

Editing states (not captured by `sb:shot`, checked by driving the stories and on
the site page): editing swaps the preview for the input in the same place with
the neutral 40% border, the check and × replace the pencil, and after a save or
cancel the pencil shows its focus ring.

## Behavior carried over, and what changed

Covered by `tests/storybook/editable.spec.ts` (each claim broken once and seen
red: focus return, blur save, Escape restore, double-click activation):
activation by focus (Tab or a press) and by double click; Enter saves, Escape
restores; the check and × buttons; leaving the field saves (`submitMode` both)
or puts the value back (`enter`); the two-state placeholder; read-only,
disabled, invalid (the input's `aria-invalid` and description); focus returns
to the pencil; a controlled `edit` started from outside focuses the input.
Added after the cross review (each spec seen red with its fix reverted): the
form submits the saved value while an edit is open; an empty required field
stops a submit, starts an edit and shows the message; without controls the
preview is a tab stop, Enter and Space edit, and Escape or a save puts focus
back on it without a new edit (also with `activationMode="dblclick"`); the Save
and × press keeps focus in the input (replayed in Safari's order: the press's
default action blurs the input before the click).

Changed on purpose:

- Props follow UI SDK's callback shape: `onValueChange(value, { reason })` runs
  when a save changes the value (Ark's `onValueCommit` / `onValueRevert`
  details are gone), and `onEditChange(edit, { reason })` reports every start,
  save and cancel. `translations` is `labels`.
- The preview has no ARIA name of its own while the pencil shows (Zag put
  `aria-label="Edit …"` on a role-less element, which ARIA does not name).
  Focusing it starts editing at once, and the input it hands focus to carries
  the label, description and validity; the pencil is the named button.
- With `controls={false}` there is no pencil, so the preview takes its place: a
  `role="button"` tab stop named like the pencil (`Edit <label>`, `labels.edit`)
  and described by the value, Enter or Space edits in every activation mode but
  `none`, and focus returns to it after a save or a cancel. That return is not
  an activation: in focus mode it does not start another edit.
- A form gets the saved value only. The input being edited carries no `name`;
  a field of its own (an `<input>` kept out of sight, `tabindex="-1"`,
  `aria-hidden`, UI SDK's hidden-input shape) carries `name`, the saved value
  and `required`. The edited input is `required` only while it shows: a
  `hidden` required input in the preview made the browser block the submit
  with nothing focused and nothing said. The form field is focusable on
  purpose: when a submit finds it empty, UI SDK's Field focuses it (the field
  always holds a `FieldError`, the app's `error` or the browser's message), and
  that focus starts an edit (`onEditChange` reason `invalid`) and moves to the
  input. Considered and not taken: cancelling the `invalid` event and starting
  the edit from it, which leaves ordering between several invalid fields to
  the pattern instead of to the browser and UI SDK. A save fires `change` on
  the form field so the Field reads its validity again and the message clears.
- The Save and × buttons keep focus in the input while pressed, so a blur save
  never runs ahead of a Cancel (the case Safari, which does not focus buttons on
  click, would get wrong).

## Dropped

The pending-values case (`stories/previews/pending-values/editable.tsx` and its
spec) checked that a controlled `value` from a source that has not produced yet
does not rebuild the app's component. That registry
(`scripts/lint-migration-registry.mjs`) holds only library components with a map
file, so a pattern's case there is rejected as an orphan. The pattern reads
`value` only inside computations (the preview text, the input's draft), never in
its body, which is what the case guarded.
