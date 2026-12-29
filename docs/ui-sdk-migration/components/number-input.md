# Number Input on UI SDK

Batch `next-batch/forms` (form controls, twin Field + control frame), UI SDK 0.1.0-beta.2 through
the repack.

| Field        | Value                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/number-input`                                                                 |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/number-input.md`                                 |
| Files        | `src/{primitives,stylex,components}/number-input.ts(x)`, `src/styles/number-input.stylex.ts` |

## Shape

```tsx
<Field>
	<NumberInput min={1} value={v()} onValueChange={(next) => setV(next)}>
		<NumberInputScrubArea>
			<FieldLabel>Tickets</FieldLabel>
		</NumberInputScrubArea>
		<NumberInputGroup>
			<NumberInputControl />
			<NumberInputDecrement />
			<NumberInputIncrement />
		</NumberInputGroup>
	</NumberInput>
</Field>
```

- UI SDK's anatomy, one styled part each. `NumberInputGroup` is rendered as the control frame
  (`render` withheld), so the box is the same as every control in a Field; the input is its
  `data-frame-control` child and the Field's success tick follows it. The step buttons draw a
  minus and a plus (`children` withheld) and are named "Decrease" / "Increase" unless
  `aria-label` says otherwise. `NumberInputScrubArea` keeps its `children` (the handle) and draws
  UI SDK's pointer-locked cursor inside them.
- FF's NumberField design (craft.md#numberfield at 80c6f1f): the steppers trail the value, −
  then +, square at the segment height (28px, 24 compact), 4px (2) in from the box with nested
  corners. One fluid hover fill is shared by both (`attachFluidHover` on the group, the
  `highlight` part) and skips a button at its bound; a stepper paints its own fill only while
  pressed. Held-repeat timing, stepping and parsing stay UI SDK's; the scrub area keeps UI SDK's
  `touch-action: none` (inline), not FF's `touch-pan-y`.
- The control frame learned a pressed state: the box takes the active fill while its control
  carries `data-scrubbing` (stylex/control-frame).
- UI SDK's scrub cancels the press, so a press on a handle inside the box scrubs without the
  frame moving focus to the input; a press without travel focuses it (UI SDK).

## Scenarios

| Inherited scenario                                            | Now                                                                                              |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Default, Stepper, Currency, Channels, Invalid, Disabled       | stories Default, Currency, Channels, Invalid, Disabled                                           |
| Locale, RootProvider                                          | stories Locale, Controller                                                                       |
| is a labelled spinbutton stepped by the keyboard              | contract (a textbox until #494; see Gaps)                                                        |
| a press without travel edits as text with everything selected | spec "a press on a handle inside the box…" (focus; UI SDK does not select)                       |
| dragging sideways scrubs the value                            | spec "dragging the label scrubs…"                                                                |
| stepper buttons step and stop at the bounds                   | spec "the step buttons step and stop at the bounds…"                                             |
| disabled turns off typing and scrubbing                       | spec, contract                                                                                   |
| locale formats the value; onValueInvalid reports overflow     | spec "a locale reads and writes…"; overflow dropped: UI SDK clamps on commit, no option keeps it |
| forms (name, required, reset)                                 | spec "a form submits…"; hydration (before and after)                                             |
| FF steppers: trailing, sizes, inset, nested corners           | spec "the steppers trail the value…" (default, compact)                                          |
| FF shared hover fill, skipping a bound; press-only own fill   | spec "one hover fill glides between the steppers…"                                               |

## Gaps

- UI SDK renders a textbox where its docs promise the spinbutton role (vercel-labs/ui#494,
  backlog); the contract targets textboxes until it lands. `checkPattern` has no spinbutton
  pattern, so the keyboard model is scenarios.
- A controlled commit reports the value before clamping (vercel-labs/ui#479) and a canceled wheel
  event still steps (vercel-labs/ui#521): known, backlog, no compensation in Glaze.
- Pointer lock does not run in headless Chrome: the scrub cursor's look is not asserted.
