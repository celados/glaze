import { Radio, RadioGroup } from '@celados/glaze/radio'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: 288,
		maxWidth: '100%',
	},
})

export default function RadioDisabled() {
	return (
		<div {...stylex.attrs(s.column)}>
			<RadioGroup aria-label="Plan" defaultValue="free">
				<Radio index={0} value="free" label="Free" />
				<Radio index={1} value="team" label="Team" disabled />
				<Radio index={2} value="enterprise" label="Enterprise" />
			</RadioGroup>
			<RadioGroup aria-label="Region" disabled defaultValue="eu">
				<Radio index={0} value="eu" label="Europe" />
				<Radio index={1} value="us" label="United States" />
			</RadioGroup>
		</div>
	)
}
