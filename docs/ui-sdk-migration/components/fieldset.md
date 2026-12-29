# Field Set on UI SDK

Batch `next-batch/forms` (form controls, twin Field + control frame), UI SDK 0.1.0-beta.2 through
the repack.

| Field        | Value                                                                                |
| ------------ | ------------------------------------------------------------------------------------ |
| UI SDK entry | `@ui-sdk/solid/field` (`FieldSet`, `FieldLegend`)                                    |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/field.md`, "Field Sets"                  |
| Files        | `src/{primitives,stylex,components}/fieldset.ts(x)`, `src/styles/fieldset.stylex.ts` |

## Shape

```tsx
<FieldSet disabled={same()}>
	<FieldLegend>Billing address</FieldLegend>
	<FieldDescription>Where we send the invoice.</FieldDescription>
	<FieldGroup>…fields…</FieldGroup>
</FieldSet>
```

- Two parts, UI SDK's verbatim: `FieldSet` (a native `<fieldset>`: named and disabled before
  scripts run) and `FieldLegend` (a native `<legend>`). Both are containers, so their children
  are UI SDK's, like `Field` and `FieldGroup`.
- The set is frameless (FF's fields are): no border, padding or margin, the content 12px apart.
  The legend is a subtitle in the text color, or `variant="label"`, the field label's look, for a
  set inside a group; it dims once while the set is disabled, and the controls dim themselves.
- The description and the fields are Glaze's Field parts; a `FieldDescription` right inside the set
  describes it (UI SDK).

## Scenarios

| Inherited scenario                                       | Now                                                                      |
| -------------------------------------------------------- | ------------------------------------------------------------------------ |
| Fieldset Default, Disabled; Field NestedFieldset         | stories Default, Disabled, Nested                                        |
| is a named group with its description                    | contract, spec                                                           |
| disables every composed control inside, each dimmed once | contract, spec (the legend dims once; the form leaves them out)          |
| Fieldset Invalid; an error marks the group invalid       | dropped: UI SDK's field set has no invalid state; errors are the fields' |
| RootProvider                                             | dropped: no controller                                                   |

## Gaps

- No pending-values case (exempt): the set holds no value.
