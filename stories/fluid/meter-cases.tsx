import * as stylex from '@stylexjs/stylex'
import { createSignal, omit } from 'solid-js'

import {
	Meter,
	MeterIndicator,
	MeterLabel,
	MeterTrack,
	MeterValue,
	type MeterProps,
} from '../../src/components/meter'
import { button } from '../../src/stylex/button'

// Meter states on UI SDK's Meter with Glaze's look
// (docs/ui-sdk-migration/components/meter.md). The e2e is
// tests/storybook/meter.spec.ts and tests/conformance/meter.contract.ts.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 24, width: 320 },
	buttons: { display: 'flex', gap: 8 },
})

/** A meter as UI SDK composes it: label, value, then the capsule. */
export function Gauge(props: { label: string } & MeterProps) {
	return (
		<Meter {...omit(props, 'label')}>
			<MeterLabel>{props.label}</MeterLabel>
			<MeterValue />
			<MeterTrack>
				<MeterIndicator />
			</MeterTrack>
		</Meter>
	)
}

/** Storage used at 68%. */
export function MeterBasic() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Gauge value={68} label="Storage used" />
		</div>
	)
}

/** Empty, partial and full, and a reading above `max` (clamped). */
export function MeterValues() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Gauge value={0} label="Empty" />
			<Gauge value={35} label="Partial" />
			<Gauge value={100} label="Full" />
			<Gauge value={140} label="Over" />
		</div>
	)
}

/** `min` / `max`, a unit `format` and `getValueLabel`. */
export function MeterFormats() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Gauge value={3} min={0} max={12} label="Seats" />
			<Gauge
				value={42}
				max={64}
				format={{ style: 'unit', unit: 'gigabyte' }}
				label="Disk"
			/>
			<Gauge
				value={3}
				max={12}
				getValueLabel={(value, details) => `${value} of ${details.max} files`}
				label="Files"
			/>
		</div>
	)
}

/** Status colors: a quota near its end in the warning and danger inks. */
export function MeterColors() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Gauge value={40} label="Brand" />
			<Gauge value={80} color="warning" label="Warning" />
			<Gauge value={95} color="danger" label="Danger" />
			<Gauge value={60} color="gray" label="Gray" />
		</div>
	)
}

/** The app holds the reading; the fill slides on the moderate spring. */
export function MeterChanging() {
	const [value, setValue] = createSignal(20)
	return (
		<div {...stylex.attrs(s.column)}>
			<Gauge value={value()} label="Battery" data-testid="battery" />
			<div {...stylex.attrs(s.buttons)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => setValue(20)}
				>
					Low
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

/** Right to left: the fill starts at the right. */
export function MeterRtl() {
	return (
		<div dir="rtl" {...stylex.attrs(s.column)}>
			<Gauge value={30} label="مساحة" data-testid="rtl" />
		</div>
	)
}

/** Native attributes, class, style and `aria-label` naming without a label. */
export function MeterNativeProps() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Meter
				value={55}
				aria-label="Native quota"
				id="native-meter"
				data-testid="native"
				class="app-meter"
				style={{ 'max-width': '240px' }}
			>
				<MeterTrack>
					<MeterIndicator />
				</MeterTrack>
			</Meter>
		</div>
	)
}
