# Password Input on UI SDK

Batch `next-batch/forms` (form controls, twin Field + control frame), UI SDK 0.1.0-beta.2 through
the repack.

| Field        | Value                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------ |
| UI SDK entry | `@ui-sdk/solid/password-input`                                                                   |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/password-input.md`                                   |
| Files        | `src/{primitives,stylex,components}/password-input.ts(x)`, `src/styles/password-input.stylex.ts` |

## Shape

```tsx
<Field>
	<FieldLabel
		action={{
			label: 'Forgot password?',
			render: (p) => <a {...p} href="/forgot" />,
		}}
	>
		Password
	</FieldLabel>
	<PasswordInput name="password" required>
		<PasswordInputControl />
		<PasswordInputToggle />
	</PasswordInput>
</Field>
```

- UI SDK's anatomy, one styled part each. The root is rendered as the control frame (`render`
  withheld): the box, with the field as its `data-frame-control` child and the Field's success
  tick after it. The toggle draws an eye, struck through while shown (`children` withheld), named
  "Show password" unless `aria-label` says otherwise.
- The browser's own reveal button (`::-ms-reveal`) is hidden: the toggle is the one way to show it.

## Scenarios

| Inherited scenario                                                  | Now                                                                       |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Default, Visible, Invalid, Disabled, InForm, ForgotPassword         | stories Default, Visible, Invalid, Disabled, Form (with the label action) |
| ForgotPasswordHiddenLabel, RootProvider                             | stories HiddenLabel, Controller                                           |
| InGroup                                                             | dropped: an input group is a composition (FieldGroup)                     |
| names the input, toggles visibility without losing value or focus   | spec "a press on the eye…"; contract (keyboard keeps focus)               |
| submits under its name, keeps the value across visibility, resets   | spec "a form submits…"; hydration (before and after)                      |
| error marks the input invalid and shows the message                 | spec "invalid…"                                                           |
| disabled keeps the value and the toggle inert                       | spec, contract                                                            |
| a story switch unmounts cleanly                                     | spec "unmounting leaves no password input alive"                          |
| a label action beside the label, outside the name, before the input | spec, contract                                                            |
| a label action stays when the label is hidden                       | spec "a hidden label keeps the name and the action"                       |

## Gaps

- Unmounting the input while its field has focus throws in UI SDK's `focusout` handler
  (vercel-labs/ui#576, backlog). The leak test and the pending-values case keep focus on the toggle;
  no workaround in the component.
- No Caps Lock design: UI SDK's `data-capslock` is there for an app's warning; Glaze draws none.
