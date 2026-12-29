> Filed upstream: https://github.com/vercel-labs/ui/issues/528 (2026-11-14).
> Status (2026-11-20, `@celados/ui-sdk-*` 0.1.0-beta.13-celados.1): fixed in 0.1.0-beta.8 (a1acd16): `multiple` infers an inline list of objects as a list of that object. The call is in `map/select.json`'s `generic.calls`.
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 with `tsc` 7.0.2, same errors).

Title: `Select` with `multiple` and object values infers `T` as `Item | Item[]`

### What happens

With `multiple: true` and object values, TypeScript infers `T` from both the multiple branch
(`value: T[]`) and the either branch of `SelectOptions` (`value: T | T[]`), so `T` becomes
`Item[] | Item`: `itemToValue`'s parameter and `onValueChange`'s value are typed with the union.
With string values, or a single object value, `T` is the item type as expected.

### Minimal reproduction

```ts
import { Select } from '@ui-sdk/solid/select'

// error TS2339: Property 'id' does not exist on type '{ id: number; }[] | { id: number; }'.
Select({ multiple: true, value: [{ id: 1 }], itemToValue: (m) => String(m.id) })

// value: ({ id: number }[] | { id: number })[], not { id: number }[]
Select({ multiple: true, value: [{ id: 1 }], onValueChange: (value) => value })

// fine: T is { id: number } / string
Select({ value: { id: 1 }, itemToValue: (m) => String(m.id) })
Select({ multiple: true, value: ['a'], onValueChange: (value) => value })
```

### Versions

`@ui-sdk/solid` 0.1.0-beta.1, `@ui-sdk/core` 0.1.0-beta.1, TypeScript 6 (`bunx tsc`).

### Expected behavior

`T` is `{ id: number }` and `itemToValue`'s parameter is typed as one item, as in the
single-value case. Writing `Select<{ id: number }, true>` works around it.
