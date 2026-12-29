> Filed upstream: https://github.com/vercel-labs/ui/issues/520 (2026-11-14).
> Status (2026-11-20, `@celados/ui-sdk-*` 0.1.0-beta.13-celados.1): unchanged since 0.1.0-beta.7: the server's `aria-describedby` still names `<field>-description` with no description (tests/ssr/components/field.test.tsx still passes on the gap). Minor.
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Partly fixed in 0.1.0-beta.7: the server's `aria-describedby` names the error by the id it renders with, so the error describes its control before hydration; it still names `<field>-description` with no description in the field (tests/ssr/components/field.test.tsx records it). Minor.
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: Field on the server: the control's `aria-describedby` names ids no element has, so an error is not announced before hydration

### What happens

A `Field` rendered on the server gives its control `aria-describedby="<id>-description <id>-error"`
whether or not those parts are there, and a `FieldError` that shows (with `invalid`, `match`)
renders with an id of its own (`id="13960000068"` in a Solid server render), not `<id>-error`. Before
hydration the control is described by nothing: the error a server marks invalid is not announced,
and a field without a description points `aria-describedby` at a missing id. After hydration the
client rewrites both and the description is right.

### Minimal reproduction

`@ui-sdk/solid/field`, Solid `2.0.0-rc.21` `renderToString`:

```tsx
renderToString(() => (
	<Field invalid>
		<FieldLabel>Handle</FieldLabel>
		<FieldControl />
		<FieldError match>That handle is taken.</FieldError>
	</Field>
))
// <input … aria-describedby="ui-sdk-1-description ui-sdk-1-error" aria-invalid="true" …>
// <div data-slot="field-error" id="13960000068" data-invalid>That handle is taken.</div>
// no element has id="ui-sdk-1-description" or id="ui-sdk-1-error"
```

### Versions

`@ui-sdk/solid` and `@ui-sdk/core` 0.1.0-beta.1, Solid `2.0.0-rc.21`, Chrome for Testing.

### Expected

The server writes `aria-describedby` with the ids of the description and error parts that render
(the error with the id it is referenced by), and leaves out parts that are not there, as the client
does after hydration.
