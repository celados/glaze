import * as stylex from '@stylexjs/stylex'

import { Label } from '../../src/components/label'
import { Radio, RadioGroup } from '../../src/components/radio'
import { Slider } from '../../src/components/slider'
import { Switch } from '../../src/components/switch'
import { input } from '../../src/stylex/input'

// Label states on UI SDK's Label with Glaze's look
// (docs/ui-sdk-migration/components/label.md). The e2e is
// tests/storybook/label.spec.ts and tests/conformance/label.contract.ts.

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 8, width: 280 },
	row: { display: 'flex', alignItems: 'center', gap: 8 },
	wide: { width: 280 },
})

/** A native input, named and focused through `for`. */
export function LabelInput() {
	return (
		<div {...stylex.attrs(s.stack)}>
			<Label for="label-email">Email</Label>
			<input id="label-email" type="email" {...input()} />
		</div>
	)
}

/** A radio group: the label names the group and focuses its checked radio. */
export function LabelRadioGroup(props: { disabled?: boolean }) {
	return (
		<div {...stylex.attrs(s.stack)}>
			<Label for="label-speed">Shipping speed</Label>
			<RadioGroup
				id="label-speed"
				defaultValue="express"
				disabled={props.disabled}
			>
				<Radio value="standard" label="Standard" index={0} />
				<Radio value="express" label="Express" index={1} />
				<Radio value="overnight" label="Overnight" index={2} />
			</RadioGroup>
		</div>
	)
}

/** A slider: the label names its thumb, and a press focuses it. */
export function LabelSlider() {
	return (
		<div {...stylex.attrs(s.stack)}>
			<Label for="label-volume">Volume</Label>
			<Slider id="label-volume" defaultValue={40} styles={s.wide} />
		</div>
	)
}

/** A switch beside its label: a press on the label toggles it. */
export function LabelSwitch() {
	return (
		<div {...stylex.attrs(s.row)}>
			<Switch id="label-updates" />
			<Label for="label-updates">Email me product updates</Label>
		</div>
	)
}

/** The control inside the label: no `id` needed. */
export function LabelWrapping() {
	return (
		<Label>
			<Switch />
			Dark mode
		</Label>
	)
}

/** `muted`: a Field's label ink, above its control. */
export function LabelMuted() {
	return (
		<div {...stylex.attrs(s.stack)}>
			<Label for="label-project" muted>
				Project name
			</Label>
			<input id="label-project" {...input()} />
		</div>
	)
}

/** Native attributes, `class`, `style` and `styles` on the `<label>`. */
export function LabelNativeProps() {
	return (
		<div {...stylex.attrs(s.stack)}>
			<Label
				for="label-native"
				id="native-label"
				data-testid="native"
				class="app-label"
				style={{ 'letter-spacing': '0.02em' }}
			>
				Native label
			</Label>
			<input id="label-native" {...input()} />
		</div>
	)
}
