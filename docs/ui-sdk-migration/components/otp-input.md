# OTP Input on UI SDK

Batch `next-batch/forms` (form controls, twin Field + control frame), UI SDK 0.1.0-beta.2 through
the repack. Glaze's pin input.

| Field        | Value                                                                                  |
| ------------ | -------------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/otp-input`                                                              |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/otp-input.md`                              |
| Files        | `src/{primitives,stylex,components}/otp-input.ts(x)`, `src/styles/otp-input.stylex.ts` |

## Shape

```tsx
<Field>
	<FieldLabel>Verification code</FieldLabel>
	<OTPInput groups={[3, 3]} onValueCommit={(code) => verify(code)} />
</Field>
```

- One export: UI SDK's root props verbatim, `children` withheld; Glaze renders the slots from
  `maxLength`, in `groups` with a dash between. One native input under the slots (UI SDK), so
  paste, autofill, undo and the form are native.
- Each slot is a small field box in the control frame's vocabulary (hairline, the neutral ring on
  the active slot, the danger ring while the input is `aria-invalid`), with a caret that blinks at
  half the loop token and stands still under reduced motion.
- Not in the control frame: there is no one box; the Field's success tick is not drawn.
- One slot per character of `maxLength` whatever `groups` says: counts past it are dropped and the slots left over form a last group (story UnevenGroups).

## Scenarios

| Inherited scenario                                           | Now                                                                                           |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Default, Filled, Invalid, Disabled, RootProvider             | stories Default, Filled, Invalid, Disabled, Controller                                        |
| Mask                                                         | dropped: UI SDK has no masked slots                                                           |
| InvalidCharacter; onValueInvalid reports a refused character | spec "typing fills… letters are ignored"; the callback dropped (UI SDK ignores the character) |
| typing moves across cells, Backspace and completion          | spec, contract                                                                                |
| invalid, masked and disabled states                          | spec (invalid, disabled; masked dropped)                                                      |
| forms                                                        | spec "a form submits the code…"; hydration (before and after)                                 |

## Gaps

- `checkPattern` has no pattern for a one-time-code field; the contract states UI SDK's rules.
