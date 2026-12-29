import * as stylex from '@stylexjs/stylex'

import { MetricCard } from '~/patterns/blocks/metric-card'

const s = stylex.create({
	grid: {
		display: 'grid',
		width: '100%',
		gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
		gap: 12,
	},
})

/** A deterministic daily series: a trend with some wave in it. */
const series = (seed: number, length: number, base: number, trend: number) =>
	Array.from({ length }, (_, i) => ({
		label: `Day ${i + 1}`,
		value: Math.round(
			base +
				trend * i +
				Math.sin(i * 0.7 + seed) * base * 0.12 +
				Math.cos(i * 1.9 + seed * 2) * base * 0.06,
		),
	}))

export default function MetricCardBasic() {
	return (
		<div {...stylex.attrs(s.grid)}>
			<MetricCard
				label="Revenue"
				data={series(1, 24, 4200, 40)}
				kind="area"
				color="var(--chart-1)"
			/>
			<MetricCard
				label="Visitors"
				data={series(2, 24, 1800, -12)}
				kind="line"
				color="var(--chart-2)"
				endDot
			/>
			<MetricCard
				label="Orders"
				data={series(3, 18, 120, 2)}
				kind="bar"
				color="var(--chart-3)"
			/>
		</div>
	)
}
