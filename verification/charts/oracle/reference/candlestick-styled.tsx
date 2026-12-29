'use client'
// Reference side of `candlestick-styled`: Grid, YAxis, ReferenceArea and ChartLegend hover dimming positive/negative candles.
import {
	Candlestick,
	CandlestickChart,
	ChartLegend,
	ChartLegendHoverProvider,
	ChartTooltip,
	Grid,
	ReferenceArea,
	XAxis,
	YAxis,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import { candlestickRows } from '../fixtures/candlestick'

const ROWS = candlestickRows()
const LEGEND_ITEMS = [
	{
		label: 'Positive',
		value: 7,
		color: 'var(--color-emerald-500, oklch(69.6% 0.17 162.48))',
	},
	{
		label: 'Negative',
		value: 3,
		color: 'var(--color-red-500, oklch(63.7% 0.237 25.331))',
	},
]

export default function CandlestickStyled() {
	const [hovered, setHovered] = useState<number | null>(null)
	return (
		<>
			<div className="oracle-box">
				<div style={{ display: 'flex', gap: 32, alignItems: 'flex-start' }}>
					<div style={{ flex: 1, minWidth: 0 }}>
						<ChartLegendHoverProvider
							hoveredIndex={hovered}
							onHoverChange={setHovered}
						>
							<CandlestickChart data={ROWS} aspectRatio="2/1">
								<Grid horizontal />
								<ReferenceArea y1={105} y2={118} strokeStyle="dashed" />
								<Candlestick fadedOpacity={0.25} />
								<XAxis />
								<YAxis />
								<ChartTooltip />
							</CandlestickChart>
						</ChartLegendHoverProvider>
					</div>
					<div style={{ width: 180 }}>
						<ChartLegend
							hoveredIndex={hovered}
							items={LEGEND_ITEMS}
							onHover={setHovered}
							title="Direction"
						/>
					</div>
				</div>
			</div>
			<div className="oracle-controls">
				<button
					id="oracle-legend-0"
					type="button"
					onClick={() => setHovered(0)}
				>
					positive
				</button>
				<button
					id="oracle-legend-1"
					type="button"
					onClick={() => setHovered(1)}
				>
					negative
				</button>
				<button
					id="oracle-legend-none"
					type="button"
					onClick={() => setHovered(null)}
				>
					none
				</button>
			</div>
		</>
	)
}
