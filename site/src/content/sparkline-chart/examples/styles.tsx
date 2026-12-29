import { SparklineChart } from '@celados/glaze/sparkline-chart'
import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import '@celados/glaze/chart.css'

export default function SparklineStyles() {
	return (
		<div {...stylex.attrs(s.grid)}>
			<div {...stylex.attrs(s.cell)}>
				<span {...stylex.attrs(s.caption)}>step · solid fill</span>
				<SparklineChart
					kind="area"
					curve="step"
					fill="solid"
					fillOpacity={0.16}
					data={data}
					height={44}
					ariaLabel="Step curve"
				/>
			</div>
			<div {...stylex.attrs(s.cell)}>
				<span {...stylex.attrs(s.caption)}>linear · gradient crosshair</span>
				<SparklineChart
					kind="line"
					curve="linear"
					crosshair="gradient"
					data={data}
					height={44}
					ariaLabel="Linear curve"
				/>
			</div>
			<div {...stylex.attrs(s.cell)}>
				<span {...stylex.attrs(s.caption)}>gap · snappy spring</span>
				<SparklineChart
					kind="area"
					data={withGap}
					height={44}
					springConfig={{ stiffness: 600, damping: 45 }}
					ariaLabel="Revenue with missing days"
				/>
			</div>
			<div {...stylex.attrs(s.cell)}>
				<span {...stylex.attrs(s.caption)}>no hover motion</span>
				<SparklineChart
					kind="line"
					hoverTransition={false}
					data={data}
					height={44}
					ariaLabel="Instant hover"
				/>
			</div>
		</div>
	)
}

const s = stylex.create({
	grid: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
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

const data = series(1, 24, 4200, 40)
// Days 10 and 11 are missing: `null` breaks the line.
const withGap = data.map((d, i) =>
	i === 9 || i === 10 ? { ...d, value: null } : d,
)
