> Filed upstream: https://github.com/vercel-labs/ui/issues/534 (2026-11-14).
> Title: FieldError is not a live region, so an error that appears after mount is not announced

### What happens

`FieldError` mounts only while it shows and carries no `aria-live` or `role`. When a field
becomes invalid after the page has loaded (validation on blur or on submit), the error text is
inserted, but screen readers say nothing: a live region inserted together with its text is not
reliably announced, and the error is otherwise only the control's `aria-describedby` target,
which is read when focus next enters the control.

Checked on `@ui-sdk/solid` 0.1.0-beta.2: `<Field invalid>` with a `FieldError` that becomes
visible after mount; the error element has neither `aria-live` nor `role="alert"`/`"status"`,
and no live region exists in the field before the error shows.

### Question

Should `FieldError` be announced when it appears? A common shape is one polite live node per
field that is present (and empty) from the first render, including the server HTML, outside the
label and description relationships, and holds the text of the errors currently shown. Errors
present at mount are not news and clearing an error says nothing.

If this is intended to be left to the app, a note in the Field docs would help.
