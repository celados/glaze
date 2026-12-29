# RadioGroup on UI SDK

Batch `next-batch/controls` (simple controls, twin Switch), UI SDK 0.1.0-beta.2 through the repack.

| Field        | Value                                                                          |
| ------------ | ------------------------------------------------------------------------------ |
| UI SDK entry | `@ui-sdk/solid/radio` (`RadioGroup`, `Radio`, `RadioIndicator`)                |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/radio.md` (Ark's radio-group)      |
| Files        | `src/{primitives,stylex,components}/radio.ts(x)`, `src/styles/radio.stylex.ts` |
| Motion       | `motion/group` (`attachFluidGroup`, `selection: 'single'`), as CheckboxGroup   |

## Shape

```tsx
<RadioGroup
	aria-label="Contact"
	value={v()}
	onValueChange={(next) => setV(next)}
>
	<Radio index={0} value="email" label="Email" />
	<Radio index={1} value="sms" label="Text message" />
</RadioGroup>
```

- FF's rows: a `<label>` around UI SDK's radio button (the circle) and its text; the dot is UI
  SDK's `RadioIndicator`, popping in on the `fast` spring through `data-starting-style` and out
  through `data-ending-style`.
- The group paints the hover highlight, the selected background that springs to the checked row
  and the keyboard ring (`attachFluidGroup`, `keyboard: false`: UI SDK moves the selection).
- `Radio` withholds `children`; `label` and `index` (the fluid row index) are its data props.

## Scenarios

| Inherited scenario                                          | Now                                                             |
| ----------------------------------------------------------- | --------------------------------------------------------------- |
| Basic, Fixture                                              | story Basic; spec "a press checks one radio…"                   |
| RadioGroup: defaultValue, required and the details callback | stories Basic, Form; spec "a form submits…"; contract           |
| roles, single selection, arrow keys and roving tab stop     | contract (APG radio group) and `checkPattern`                   |
| RootProvider: an outside call selects the held group        | story Controller; spec                                          |
| releases layers on unmount                                  | spec "unmounting leaves no radio or group layer"                |
| MachineProps (orientation)                                  | dropped: UI SDK's radio has no orientation; arrows on both axes |
| InvalidItem                                                 | dropped: Field's invalid look is Field's, not the row's         |
| Clipboard / Fieldset / FileUpload / PasswordInput specs     | dropped: other components                                       |

## Gaps

- `checkPattern` counts the hidden native radios ([#514](https://github.com/vercel-labs/ui/issues/514)):
  a `known` entry scoped to the two rules it trips.
- The fluid group (`src/motion/fluid/group.ts`) is still on the `notRebuilt` list of
  `scripts/lint-dom-contract.mjs`; CheckboxGroup and RadioGroup both use it.
