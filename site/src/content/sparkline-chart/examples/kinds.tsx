import { SparklineChart } from '@celados/glaze/sparkline-chart'
import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import '@celados/glaze/chart.css'

export default function SparklineKinds() {
	return (
		<div {...stylex.attrs(s.grid)}>
			<div {...stylex.attrs(s.cell)}>
				<span {...stylex.attrs(s.caption)}>Revenue</span>
				<SparklineChart
					kind="area"
					data={revenue}
					color="var(--chart-1)"
					height={44}
					ariaLabel="Revenue"
				/>
			</div>
			<div {...stylex.attrs(s.cell)}>
				<span {...stylex.attrs(s.caption)}>Visitors</span>
				<SparklineChart
					kind="line"
					data={visitors}
					color="var(--chart-2)"
					height={44}
					endDot
					ariaLabel="Visitors"
				/>
			</div>
			<div {...stylex.attrs(s.cell)}>
				<span {...stylex.attrs(s.caption)}>Orders</span>
				<SparklineChart
					kind="bar"
					data={orders}
					color="var(--chart-3)"
					height={44}
					yDomain={[0, null]}
					ariaLabel="Orders"
				/>
			</div>
		</div>
	)
}

const s = stylex.create({
	grid: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
		gap: 24,
		width: '100%',
	},
	cell: { display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 },
	caption: {
		color: colors.mutedForeground,
		fontFamily: font.sans,
		fontSize: 12,
	},
})

// A deterministic wavy series: `length` days around `base`, drifting by `trend` a day.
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

const revenue = series(1, 24, 4200, 40)
const visitors = series(2, 24, 1800, -12)
const orders = series(3, 18, 120, 2)
