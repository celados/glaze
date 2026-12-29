import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	readout: { margin: 0, fontSize: size.text, color: colors.mutedForeground },
})

export default function SegmentedControlBasic() {
	const [range, setRange] = createSignal<string | null>('week')
	return (
		<div {...stylex.props(s.column)}>
			<SegmentedControl
				aria-label="Range"
				value={range()}
				onValueChange={setRange}
			>
				<SegmentedControlItem value="day" label="Day" />
				<SegmentedControlItem value="week" label="Week" />
				<SegmentedControlItem value="month" label="Month" />
			</SegmentedControl>
			<p {...stylex.props(s.readout)}>Showing one {range()}.</p>
		</div>
	)
}
