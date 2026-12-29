import { Label } from '@celados/glaze/label'
import { Radio, RadioGroup } from '@celados/glaze/radio'
import { Slider } from '@celados/glaze/slider'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 8, width: 280 },
	column: { display: 'flex', flexDirection: 'column', gap: 24 },
})

export default function LabelControls() {
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(s.stack)}>
				<Label for="label-speed">Shipping speed</Label>
				<RadioGroup id="label-speed" defaultValue="express">
					<Radio index={0} value="standard" label="Standard" />
					<Radio index={1} value="express" label="Express" />
					<Radio index={2} value="overnight" label="Overnight" />
				</RadioGroup>
			</div>
			<div {...stylex.attrs(s.stack)}>
				<Label for="label-volume">Volume</Label>
				<Slider id="label-volume" size="compact" defaultValue={40} />
			</div>
		</div>
	)
}
