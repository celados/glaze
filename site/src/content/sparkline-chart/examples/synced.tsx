import { SparklineChart } from '@celados/glaze/sparkline-chart'
import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import '@celados/glaze/chart.css'

const compact = new Intl.NumberFormat('en', {
	notation: 'compact',
	maximumFractionDigits: 1,
})

export default function SparklineSynced() {
	const [hoverIndex, setHoverIndex] = createSignal<number | null>(null)
	return (
		<div {...stylex.attrs(s.stack)}>
			<For each={rows}>
				{(row) => (
					<div {...stylex.attrs(s.row)}>
						<span {...stylex.attrs(s.label)}>{row.label}</span>
						<SparklineChart
							kind="line"
							data={row.data}
							color={row.color}
							height={28}
							hoverIndex={hoverIndex()}
							onHoverChange={setHoverIndex}
							ariaLabel={row.label}
						/>
						<span {...stylex.attrs(s.value)}>
							{compact.format(
								row.data[hoverIndex() ?? row.data.length - 1]?.value ?? 0,
							)}
						</span>
					</div>
				)}
			</For>
		</div>
	)
}

const s = stylex.create({
	stack: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		maxWidth: 480,
	},
	row: {
		display: 'grid',
		gridTemplateColumns: '5rem minmax(0, 1fr) 4rem',
		alignItems: 'center',
		gap: 12,
	},
	label: { color: colors.mutedForeground, fontFamily: font.sans, fontSize: 13 },
	value: {
		color: colors.foreground,
		fontFamily: font.sans,
		fontSize: 14,
		fontVariantNumeric: 'tabular-nums',
		textAlign: 'right',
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

const rows = [
	{ label: 'Revenue', data: series(1, 24, 4200, 40), color: 'var(--chart-1)' },
	{
		label: 'Visitors',
		data: series(2, 24, 1800, -12),
		color: 'var(--chart-2)',
	},
	{ label: 'Orders', data: series(3, 24, 120, 2), color: 'var(--chart-3)' },
]
