import { input } from '@celados/glaze/stylex/input'
import { labelStyle } from '@celados/glaze/stylex/label'
import * as stylex from '@stylexjs/stylex'
import { Label } from '@ui-sdk/solid/label'

import { Label as Styled } from '../../src/components/label'
import { RadioGroup, Radio } from '../../src/components/radio'

// "Composed from the layers": a label from `primitives/label` and
// `stylex/label` only, beside the pre-bound Label; both name a radio group
// and focus its checked radio (tests/storybook/label.spec.ts).

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 8, width: 280 },
})

export function LabelComposed() {
	return (
		<div {...stylex.attrs(s.stack)}>
			<Label for="composed-plan" {...labelStyle().root()}>
				Composed plan
			</Label>
			<RadioGroup id="composed-plan" defaultValue="pro">
				<Radio value="free" label="Free" index={0} />
				<Radio value="pro" label="Pro" index={1} />
			</RadioGroup>
			<Styled for="prebound-plan">Pre-bound plan</Styled>
			<RadioGroup id="prebound-plan" defaultValue="pro">
				<Radio value="free" label="Free" index={0} />
				<Radio value="pro" label="Pro" index={1} />
			</RadioGroup>
			<input aria-label="After" {...input()} />
		</div>
	)
}
