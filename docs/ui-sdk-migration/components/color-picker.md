# Color Picker on UI SDK

Batch `next-batch/forms` (form controls), UI SDK 0.1.0-beta.2 through the repack; redrawn after
Fluid Functionalism's panel on 2026-11-28 (UI SDK 0.1.0-beta.18-celados.3, FF 1f71664).

| Field        | Value                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------- |
| UI SDK entry | `@ui-sdk/solid/color-picker`                                                                 |
| Docs page    | `node_modules/@ui-sdk/solid/docs/components/color-picker.md`                                 |
| Files        | `src/{primitives,stylex,components}/color-picker.ts(x)`, `src/styles/color-picker.stylex.ts` |

## Shape

```tsx
<ColorPicker aria-label="Brand color" swatches={presets} value={c()} onValueChange={setC} />

// A row of presets ending in a custom swatch that opens the full picker
<div role="group" aria-label="Background">
	<For each={presets}>
		{(p) => (
			<button type="button" aria-label={p} aria-pressed={c() === p ? 'true' : 'false'}
				{...colorSwatch(p)} onClick={() => setC(p)} />
		)}
	</For>
	<ColorPickerPopover aria-label="Custom background" trigger="swatch" triggerLabel="Custom color"
		triggerSelected={!presets.includes(c())} value={c()} onValueChange={setC} />
</div>
```

- `ColorPicker`: UI SDK's root props verbatim, `children` withheld, FF's card: the square (a
  canvas for OKLCH and sRGB), the full-saturation hue rail from UI SDK's `--color-slider-spectrum`,
  the alpha rail, a row with the format menu (Glaze's Menu, radio rows) and
  the eyedropper, a row with the field and the alpha percent (UI SDK's `ColorPickerChannelInput`),
  and FF's swatch strip (36px cells under one `attachFluidHover`, the selected one banded).
- `ColorPickerPopover`: the same panel in Glaze's Popover inside the root (UI SDK's recipe). The
  trigger is FF's field (label, tile, hex) or a bare swatch; `presentation` defaults to `auto`, a
  sheet on small touch screens. The root is an inline group around the trigger: its value, form
  input and controller are the trigger's and the panel's.
- `colorSwatch(color)` (`stylex/color-picker`) paints any `<button>` with the swatch trigger's
  tile; `aria-pressed="true"` rings it. Presets beside the popover are the app's buttons.
- Format: `format` is UI SDK's and controls the menu; otherwise `defaultFormat` and the menu
  hold it. A format alone does not rewrite the value in UI SDK, so the menu flushes the new
  format and writes the color again through the controller (`reason: 'imperative'`), the way UI
  SDK's own basic example re-formats the value (`formatColor(parseColor(value), next)`).
- Thumbs are rounded squares (the `mark` radius, 1px under sharp) in the live color over a
  checkerboard, with a white border and a soft shadow; a press on the square or a rail grows its
  thumb on the fast spring, a hover lifts its shadow. A rail's element is its thumb's travel, 8px
  inside the visible rail (its `::before`), so a thumb at 0 or 100% stays on the rail.

## Scenarios

| Inherited scenario                                                 | Now                                                                       |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Default, Alpha, WithSwatches, NamedSwatches, Disabled, Controlled  | stories Default, Swatches, Disabled (and read-only), Controller           |
| Rgb, Hsl, Oklch, OklchFormat, FormatOpen                           | stories Formats (the menu, controlled; OKLCH first), Spaces               |
| Popover, PopoverOpen, FixturePopover, PopoverBare                  | stories Popover (field trigger), SwatchRow, PopoverSheet                  |
| PopoverDisabled                                                    | story PopoverDisabled                                                     |
| roles, names and the starting value                                | contract                                                                  |
| the square by keyboard and pointer                                 | spec (a press moves, grows the thumb, commits on lift), contract (keys)   |
| the hex field drafts, commits and drops what is not a color        | spec                                                                      |
| alpha is a whole percent                                           | spec (Home on the rail, the percent field)                                |
| the format menu re-emits the color                                 | spec, contract (menu button, checked row)                                 |
| swatches set the color, the eyedropper hides without support       | spec                                                                      |
| a disabled panel dims, ignores input and leaves the tab order      | spec, contract                                                            |
| the popover opens from its trigger, Escape returns focus           | spec (swatch row), contract; on a small touch screen a sheet (spec)       |
| releases its listeners on unmount                                  | spec (unmount)                                                            |
| numeric channels nudge, clamp, wrap; a drag on a channel scrubs it | dropped from the styled panel: `ColorPickerChannelInput` on the primitive |
| RemovableTrigger, PopoverRemove, PopoverRight                      | dropped: a remove control and the side are the app's (`side`, `align`)    |
| channel tooltips name the fields                                   | dropped: one text field in the format's syntax                            |

## Gaps

- RGB, HSL and OKLCH show one text field in the format's CSS syntax, not FF's per-channel
  fields: UI SDK's channel inputs edit only the space's own channels (`ColorChannel`: "which
  ones there are depends on the space"), and the square needs HSV.
- No hover ghost ring on the square (FF draws one under a hidden cursor): it needs pointer
  tracking of Glaze's own; the square shows a crosshair.
- Hex reads `#6B97FF` in one field (FF shows a muted `#` before the digits).
- The panel reads `format` and `space` in its body (the menu's label, the hex capitals): a
  pending `format` would suspend the panel, not only the root. Neither is expected to be async.
- The eyedropper's pick itself is not tested (it needs the browser's screen picker).
