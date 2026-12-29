import {
	Meter,
	MeterIndicator,
	MeterLabel,
	MeterTrack,
	MeterValue,
} from '@celados/glaze/meter'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 24,
		width: 320,
		maxWidth: '100%',
	},
})

const quotas = [
	{ label: 'Seats', value: 40, color: undefined },
	{ label: 'API calls', value: 82, color: 'warning' },
	{ label: 'Storage', value: 96, color: 'danger' },
	{ label: 'Archive', value: 60, color: 'gray' },
] as const

export default function MeterColors() {
	return (
		<div {...stylex.props(s.column)}>
			<For each={quotas}>
				{(quota) => (
					<Meter value={quota.value} color={quota.color}>
						<MeterLabel>{quota.label}</MeterLabel>
						<MeterValue />
						<MeterTrack>
							<MeterIndicator />
						</MeterTrack>
					</Meter>
				)}
			</For>
		</div>
	)
}
