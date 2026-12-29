import { meterStyle } from '@celados/glaze/stylex/meter'
import * as stylex from '@stylexjs/stylex'
import {
	Meter,
	MeterIndicator,
	MeterLabel,
	MeterTrack,
	MeterValue,
} from '@ui-sdk/solid/meter'

import { Gauge } from './meter-cases'

// "Composed from the layers": a meter from `primitives/meter` and
// `stylex/meter` only, beside the pre-bound one; the fill slides on
// UI SDK's `--meter-value` in CSS, so no motion module is needed.
// tests/storybook/meter.spec.ts checks both alike.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 24, width: 320 },
})

export function MeterComposed() {
	const m = meterStyle()
	return (
		<div {...stylex.props(s.column)}>
			<Meter {...m.root()} value={68} data-testid="composed">
				<MeterLabel {...m.label()}>Composed storage</MeterLabel>
				<MeterValue {...m.value()} />
				<MeterTrack {...m.track()}>
					<MeterIndicator {...m.indicator()} />
				</MeterTrack>
			</Meter>
			<Gauge value={68} label="Pre-bound storage" data-testid="prebound" />
		</div>
	)
}
