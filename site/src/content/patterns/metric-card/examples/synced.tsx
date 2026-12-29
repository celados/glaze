import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { MetricCard } from '~/patterns/blocks/metric-card'

const s = stylex.create({
	grid: {
		display: 'grid',
		width: '100%',
		gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
		gap: 12,
	},
})

const series = (seed: number, base: number, trend: number) =>
	Array.from({ length: 24 }, (_, i) => ({
		label: `Day ${i + 1}`,
		value: Math.round(
			base +
				trend * i +
				Math.sin(i * 0.7 + seed) * base * 0.12 +
				Math.cos(i * 1.9 + seed * 2) * base * 0.06,
		),
	}))

export default function MetricCardSynced() {
	// One hovered day for all three cards.
	const [day, setDay] = createSignal<number | null>(null)
	return (
		<div {...stylex.attrs(s.grid)}>
			<MetricCard
				label="Revenue"
				data={series(1, 4200, 40)}
				kind="area"
				color="var(--chart-1)"
				hoverIndex={day()}
				onHoverChange={setDay}
			/>
			<MetricCard
				label="Visitors"
				data={series(2, 1800, -12)}
				kind="line"
				color="var(--chart-2)"
				endDot
				hoverIndex={day()}
				onHoverChange={setDay}
			/>
			<MetricCard
				label="Orders"
				data={series(3, 120, 2)}
				kind="bar"
				color="var(--chart-3)"
				hoverIndex={day()}
				onHoverChange={setDay}
			/>
		</div>
	)
}
