import {
	Meter,
	MeterIndicator,
	MeterLabel,
	MeterTrack,
	MeterValue,
} from '@celados/glaze/meter'
import { button } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: 320,
		maxWidth: '100%',
	},
	buttons: { display: 'flex', gap: 8 },
})

export default function MeterChanging() {
	const [value, setValue] = createSignal(20)
	return (
		<div {...stylex.props(s.column)}>
			<Meter value={value()} color={value() < 25 ? 'danger' : undefined}>
				<MeterLabel>Battery</MeterLabel>
				<MeterValue />
				<MeterTrack>
					<MeterIndicator />
				</MeterTrack>
			</Meter>
			<div {...stylex.props(s.buttons)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => setValue(15)}
				>
					Drain
				</button>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => setValue(90)}
				>
					Charge
				</button>
			</div>
		</div>
	)
}
