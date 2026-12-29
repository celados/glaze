> Filed upstream: https://github.com/vercel-labs/ui/issues/521 (2026-11-14).
> Status (2026-11-17, `@celados/ui-sdk-*` 0.1.0-beta.7-celados.1): Closed upstream before 0.1.0-beta.7 (fixed).
> Still reproduces at 0.1.0-beta.2 (re-checked 2026-11-14 on raw UI SDK, Chrome for Testing; same result as below).

Title: NumberInput steps on a wheel event the app canceled

### What happens

With `wheel` on, an app `wheel` listener that calls `preventDefault()` before the input sees
the event (a capture listener on an ancestor, or a listener on the input that runs first) does
not stop the step: the value changes. A canceled `keydown`, `beforeinput` or `pointerdown` on a
step button is honoured (no step), so the wheel is the odd one out.

### Reproduction

`@ui-sdk/solid@0.1.0-beta.1`, Chrome 14x.

```tsx
<div
	ref={(el) => el.addEventListener('wheel', (e) => e.preventDefault(), true)}
>
	<NumberInput defaultValue={5} wheel>
		<NumberInputGroup>
			<NumberInputControl aria-label="Blocked" />
		</NumberInputGroup>
	</NumberInput>
</div>
```

Focus the input, scroll over it: 5 → 6.

### Expected

As for keys and presses: a wheel event whose `defaultPrevented` is true does not step.
