import {
	Meter,
	MeterIndicator,
	MeterLabel,
	MeterTrack,
	MeterValue,
} from '@celados/glaze/meter'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: { width: 320, maxWidth: '100%' },
})

export default function MeterBasic() {
	return (
		<div {...stylex.props(s.column)}>
			<Meter value={68}>
				<MeterLabel>Storage used</MeterLabel>
				<MeterValue />
				<MeterTrack>
					<MeterIndicator />
				</MeterTrack>
			</Meter>
		</div>
	)
}
