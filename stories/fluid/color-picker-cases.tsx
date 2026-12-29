import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

import {
	ColorPicker,
	ColorPickerPopover,
	createColorPickerController,
	type ColorFormat,
} from '../../src/components/color-picker'
import { Field, FieldLabel } from '../../src/components/field'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { colorSwatch } from '../../src/stylex/color-picker'
import { DemoColumn } from '../previews/demo-column'
import { Readout } from './input-story'

// Color Picker on UI SDK (docs/ui-sdk-migration/components/color-picker.md):
// each case is one of UI SDK's documented states, or one of Fluid
// Functionalism's, with Glaze's look. The e2e is
// tests/storybook/color-picker.spec.ts and
// tests/conformance/color-picker.contract.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'flex-start',
		gap: 24,
	},
	swatchRow: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: 8,
	},
})

export const presets = [
	'#ef4444',
	'#f97316',
	'#eab308',
	'#22c55e',
	'#0ea5e9',
	'#6366f1',
	'#a855f7',
	'#ec4899',
]

/** FF's default: HEX, the alpha rail and percent; the value, reason, commit. */
export function ColorPickerDefault() {
	const [value, setValue] = createSignal('#6B97FF')
	const [reason, setReason] = createSignal('none')
	const [commit, setCommit] = createSignal('none')
	return (
		<div {...stylex.props(s.column)}>
			<ColorPicker
				aria-label="Brand color"
				value={value()}
				onValueChange={(next, details) => {
					setValue(next)
					setReason(details.reason)
				}}
				onValueCommit={(next, details) =>
					setCommit(`${next} ${details.reason}`)
				}
			/>
			<Readout name="value">{value()}</Readout>
			<Readout name="reason">{reason()}</Readout>
			<Readout name="commit">{commit()}</Readout>
		</div>
	)
}

/** The format menu: each format writes the color again; `format` controlled. */
export function ColorPickerFormats() {
	const [value, setValue] = createSignal('#6B97FF')
	const [format, setFormat] = createSignal<ColorFormat>('hex')
	return (
		<div {...stylex.props(s.row)}>
			<div {...stylex.props(s.column)}>
				<ColorPicker
					aria-label="Formatted color"
					format={format()}
					onFormatChange={setFormat}
					value={value()}
					onValueChange={(next) => setValue(next)}
				/>
				<Readout name="format" label="Format">
					{format()}
				</Readout>
				<Readout name="value" label="Value">
					{value()}
				</Readout>
			</div>
			<ColorPicker
				aria-label="OKLCH first"
				defaultFormat="oklch"
				formats={['oklch', 'hex']}
				inputLabel="OKLCH first value"
				defaultValue="oklch(0.6926 0.1606 265.19)"
			/>
		</div>
	)
}

/** Without alpha, and with one format (no menu: the eyedropper moves down). */
export function ColorPickerCompact() {
	return (
		<div {...stylex.props(s.row)}>
			<ColorPicker
				aria-label="Opaque color"
				alpha={false}
				inputLabel="Opaque hex"
				eyeDropperLabel="Pick opaque color"
				defaultValue="#22c55e"
			/>
			<ColorPicker
				aria-label="Hex only"
				formats={['hex']}
				inputLabel="Hex only value"
				eyeDropperLabel="Pick hex only color"
				alphaLabel="Hex only alpha"
				defaultValue="#a855f7"
			/>
		</div>
	)
}

/** Presets: FF's swatch strip; one is selected while it is the color. */
export function ColorPickerSwatches() {
	const [value, setValue] = createSignal('#22c55e')
	return (
		<div {...stylex.props(s.column)}>
			<ColorPicker
				aria-label="Label color"
				swatches={presets}
				value={value()}
				onValueChange={(next) => setValue(next)}
			/>
			<Readout name="value">{value()}</Readout>
		</div>
	)
}

/** Other spaces: HSL, and OKLCH, whose square UI SDK paints on a canvas. */
export function ColorPickerSpaces() {
	return (
		<div {...stylex.props(s.row)}>
			<ColorPicker
				aria-label="HSL color"
				space="hsl"
				inputLabel="HSL"
				defaultValue="hsl(220 60% 50%)"
			/>
			<ColorPicker
				aria-label="OKLCH color"
				space="oklch"
				inputLabel="OKLCH"
				defaultValue="oklch(0.62 0.19 259)"
			/>
		</div>
	)
}

/** Disabled (dimmed, out of reach) and read-only (focusable, unchanged). */
export function ColorPickerDisabled() {
	return (
		<div {...stylex.props(s.row)}>
			<ColorPicker
				aria-label="Disabled color"
				inputLabel="Disabled hex"
				alphaLabel="Disabled alpha"
				eyeDropperLabel="Pick disabled color"
				swatches={presets.slice(0, 4)}
				swatchesLabel="Disabled presets"
				defaultValue="#6366f1"
				disabled
			/>
			<ColorPicker
				aria-label="Read-only color"
				inputLabel="Read-only hex"
				alphaLabel="Read-only alpha"
				eyeDropperLabel="Pick read-only color"
				swatches={presets.slice(0, 4)}
				swatchesLabel="Read-only presets"
				defaultValue="#6366f1"
				readOnly
			/>
		</div>
	)
}

/** In a Field and a form: the label names the group; the value submits. */
export function ColorPickerForm() {
	const [submitted, setSubmitted] = createSignal('none')
	return (
		<DemoColumn width={320}>
			<form
				{...stylex.props(s.column)}
				onSubmit={(event) => {
					event.preventDefault()
					setSubmitted(
						[...new FormData(event.currentTarget)]
							.map(([name, value]) => `${name}=${String(value)}`)
							.join('&') || 'nothing',
					)
				}}
			>
				<Field>
					<FieldLabel>Accent</FieldLabel>
					<ColorPicker
						name="accent"
						defaultValue="#ec4899"
						swatches={presets}
					/>
				</Field>
				<div {...stylex.props(s.swatchRow)}>
					<button type="submit" {...button({ variant: 'primary' })}>
						Save
					</button>
					<button type="reset" {...button({ variant: 'secondary' })}>
						Reset
					</button>
				</div>
				<Readout name="submitted" label="Submitted">
					{submitted()}
				</Readout>
			</form>
		</DemoColumn>
	)
}

/** A controller sets the color from outside (`reason: 'imperative'`). */
export function ColorPickerController() {
	const picker = createColorPickerController()
	const [value, setValue] = createSignal('#0ea5e9')
	return (
		<div {...stylex.props(s.column)}>
			<div>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => picker.setValue('rebeccapurple')}
				>
					Use rebeccapurple
				</button>
			</div>
			<ColorPicker
				aria-label="Controlled color"
				controller={picker}
				value={value()}
				onValueChange={(next) => setValue(next)}
			/>
			<Readout name="value">{value()}</Readout>
		</div>
	)
}

/** FF's popover: the field trigger (label, tile, hex) opens the panel. */
export function ColorPickerPopoverField() {
	const [value, setValue] = createSignal('#6B97FF')
	return (
		<div {...stylex.props(s.column)}>
			<ColorPickerPopover
				aria-label="Fill"
				triggerLabel="Fill"
				value={value()}
				onValueChange={(next) => setValue(next)}
			/>
			<Readout name="value" label="Value">
				{value()}
			</Readout>
		</div>
	)
}

/**
 * FF's removable trigger (`onRemove`): the field trigger and an X in one
 * field; the X drops the fill and "+ Add fill" brings it back.
 */
export function ColorPickerRemovable() {
	const [value, setValue] = createSignal<string | null>('#6B97FF')
	return (
		<div {...stylex.props(s.column)}>
			<Show
				when={value()}
				fallback={
					<button
						type="button"
						{...button({ variant: 'tertiary' })}
						onClick={() => setValue('#6B97FF')}
					>
						+ Add fill
					</button>
				}
			>
				{(color) => (
					<ColorPickerPopover
						aria-label="Fill"
						triggerLabel="Fill"
						value={color()}
						onValueChange={(next) => setValue(next)}
						onRemove={() => setValue(null)}
					/>
				)}
			</Show>
			<Readout name="value" label="Fill">
				{value() ?? 'No fill'}
			</Readout>
		</div>
	)
}

/** The format menu open from the start (`defaultFormatOpen`). */
export function ColorPickerFormatOpen() {
	return (
		<ColorPicker
			aria-label="Brand color"
			defaultValue="#6B97FF"
			defaultFormatOpen
		/>
	)
}

/**
 * A row of presets ending in a custom swatch that opens the full picker: the
 * presets are `colorSwatch()` buttons, the custom one `ColorPickerPopover`'s
 * swatch trigger, ringed while the color is not a preset.
 */
export function ColorPickerSwatchRow() {
	const [value, setValue] = createSignal('#7c3aed')
	const custom = () => !presets.includes(value())
	return (
		<div {...stylex.props(s.column)}>
			<div role="group" aria-label="Background" {...stylex.props(s.swatchRow)}>
				<For each={presets.slice(0, 6)}>
					{(preset) => (
						<button
							type="button"
							aria-label={preset}
							aria-pressed={value() === preset ? 'true' : 'false'}
							{...colorSwatch(preset)}
							onClick={() => setValue(preset)}
						/>
					)}
				</For>
				<ColorPickerPopover
					aria-label="Custom background"
					trigger="swatch"
					triggerLabel="Custom color"
					triggerSelected={custom()}
					value={value()}
					onValueChange={(next) => setValue(next)}
				/>
			</div>
			<Readout name="value" label="Background">
				{value()}
			</Readout>
		</div>
	)
}

/** The popover as a sheet (`presentation="sheet"`; `auto` on small touch). */
export function ColorPickerPopoverSheet() {
	return (
		<ColorPickerPopover
			aria-label="Sheet color"
			triggerLabel="Sheet"
			presentation="sheet"
			defaultValue="#f97316"
			swatches={presets}
		/>
	)
}

/** Disabled triggers: the field and the swatch, neither opens. */
export function ColorPickerPopoverDisabled() {
	return (
		<div {...stylex.props(s.swatchRow)}>
			<ColorPickerPopover
				aria-label="Disabled fill"
				triggerLabel="Fill"
				defaultValue="#6B97FF"
				disabled
			/>
			<ColorPickerPopover
				aria-label="Disabled swatch"
				trigger="swatch"
				triggerLabel="Disabled custom color"
				defaultValue="#6B97FF"
				disabled
			/>
		</div>
	)
}
