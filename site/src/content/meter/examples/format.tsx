import {
	Meter,
	MeterIndicator,
	MeterLabel,
	MeterTrack,
	MeterValue,
} from '@celados/glaze/meter'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 24,
		width: 320,
		maxWidth: '100%',
	},
})

export default function MeterFormat() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Meter value={42} max={64} format={{ style: 'unit', unit: 'gigabyte' }}>
				<MeterLabel>Disk</MeterLabel>
				<MeterValue />
				<MeterTrack>
					<MeterIndicator />
				</MeterTrack>
			</Meter>
			<Meter
				value={3}
				max={12}
				format={(value: number) => `${value} of 12`}
				getValueLabel={(value, details) =>
					`${value} of ${details.max} seats taken`
				}
			>
				<MeterLabel>Seats</MeterLabel>
				<MeterValue />
				<MeterTrack>
					<MeterIndicator />
				</MeterTrack>
			</Meter>
		</div>
	)
}
