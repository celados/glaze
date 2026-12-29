import { createSignal } from 'solid-js'

import {
	Meter,
	MeterIndicator,
	MeterLabel,
	MeterTrack,
	MeterValue,
} from '../../../../src/components/meter'

export const claim = '[data-slot^="meter"]'

export function Fixture() {
	const [value, setValue] = createSignal(40)
	return (
		<div style={{ width: '320px' }}>
			<button type="button" onClick={() => setValue(80)}>
				Set meter 80
			</button>
			<Meter value={value()}>
				<MeterLabel>Server quota</MeterLabel>
				<MeterValue />
				<MeterTrack>
					<MeterIndicator />
				</MeterTrack>
			</Meter>
		</div>
	)
}
