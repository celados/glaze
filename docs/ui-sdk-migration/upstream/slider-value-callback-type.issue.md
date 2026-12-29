> Filed upstream: https://github.com/vercel-labs/ui/issues/531 (2026-11-14).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Fixed in 0.1.0-beta.7: a number slider's `onValueChange` is typed `number` (the props gate, `map/slider.json`, now expects it).
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 with `tsc` 7.0.2, same errors).

# Slider: a number slider's `onValueChange` value is typed `number | (number[] & number)`

## What happens

In `@ui-sdk/solid/slider`, the value `onValueChange` and `onValueCommit` receive is
typed with an extra intersection arm. For a slider whose value is a number, the
callback's `value` is `number | (number[] & number)`; for an array,
`number[] | (number & number[])`. This holds whether `Value` is inferred from
`value`, `defaultValue` or `controller`, and when it is given explicitly
(`<Slider<number>>`).

The extra arm is assignable to the intended type, so `setValue(next)` compiles,
but the hover type is confusing and an exact-type check fails.

## Minimal reproduction

```tsx
import { Slider } from '@ui-sdk/solid/slider'

type Equal<A, B> =
	(<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
		? true
		: false
const exact = <T,>(value: T, ok: Equal<T, number>) => value

;<Slider<number>
	onValueChange={(next) => {
		exact(next, true) // error: next is number | (number[] & number)
	}}
/>
```

## Versions

`@ui-sdk/solid` 0.1.0-beta.1, `@ui-sdk/core` 0.1.0-beta.1, TypeScript 5.x / tsgo.

## Expected

`value` is `Value`: `number` for `Slider<number>`, `number[]` for `Slider<number[]>`,
as `SliderOptions<Value>["onValueChange"]` declares in `@ui-sdk/core/slider`.
