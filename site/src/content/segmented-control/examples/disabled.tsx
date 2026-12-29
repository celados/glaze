import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
})

export default function SegmentedControlDisabled() {
	return (
		<div {...stylex.props(s.column)}>
			<SegmentedControl aria-label="Plan" defaultValue="free">
				<SegmentedControlItem value="free" label="Free" />
				<SegmentedControlItem value="team" label="Team" disabled />
				<SegmentedControlItem value="business" label="Business" />
			</SegmentedControl>
			<SegmentedControl aria-label="Billing" defaultValue="monthly" disabled>
				<SegmentedControlItem value="monthly" label="Monthly" />
				<SegmentedControlItem value="yearly" label="Yearly" />
			</SegmentedControl>
		</div>
	)
}
