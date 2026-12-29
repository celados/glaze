'use client'
// Reference side of `candlestick-default` (matches showcase/components/demos/candlestick.tsx) with data update.
import {
	Candlestick,
	CandlestickChart,
	ChartTooltip,
	XAxis,
} from '@showcase/migrated-charts'
import { useState } from 'react'

import {
	candlestickRows,
	candlestickRowsUpdated,
} from '../fixtures/candlestick'

const ROWS = candlestickRows()
const UPDATED = candlestickRowsUpdated()

export default function CandlestickDefault() {
	const [updated, setUpdated] = useState(false)
	return (
		<>
			<div className="oracle-box">
				<CandlestickChart
					data={updated ? UPDATED : ROWS}
					margin={{ top: 16, right: 16, bottom: 40, left: 16 }}
					style={{ height: 320 }}
				>
					<Candlestick fadedOpacity={0.25} />
					<ChartTooltip />
					<XAxis />
				</CandlestickChart>
			</div>
			<div className="oracle-controls">
				<button
					id="oracle-update"
					type="button"
					onClick={() => setUpdated((u) => !u)}
				>
					update
				</button>
			</div>
		</>
	)
}
