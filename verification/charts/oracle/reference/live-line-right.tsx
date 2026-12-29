'use client'
import type { CSSProperties } from 'react'

// Reference side of `live-line-right`: right-hand Y axis, `nowOffsetUnits={1}`, `exaggerate`, default tooltip, `pulse={false}` so post-update shots settle cleanly.
import {
	ChartTooltip,
	LiveLine,
	LiveLineChart,
	LiveXAxis,
	LiveYAxis,
} from '@showcase/migrated-charts'
import { useEffect, useRef, useState } from 'react'

import {
	advanceOracleClock,
	formatUsd,
	LIVE_BASE_MS,
	LIVE_WINDOW_SECS,
	liveLineAdvance,
	liveLineSeed,
	ORACLE_MONO_FONT,
	setOracleClock,
} from '../fixtures/live-line'

const SEED = liveLineSeed()
const FONT_WRAP = {
	'--font-mono': ORACLE_MONO_FONT,
	'--radius': '8px',
	WebkitFontSmoothing: 'antialiased',
} as CSSProperties

export default function LiveLineRight() {
	const restoreRef = useRef<(() => void) | null>(null)
	if (restoreRef.current === null) {
		restoreRef.current = setOracleClock(LIVE_BASE_MS)
	}
	useEffect(() => () => restoreRef.current?.(), [])

	const [data, setData] = useState(SEED)
	const [value, setValue] = useState(SEED[SEED.length - 1]?.value ?? 0)
	const tickRef = useRef(0)

	const pushTick = () => {
		tickRef.current += 1
		const next = liveLineAdvance(data, tickRef.current)
		advanceOracleClock(next.nowMs)
		setData(next.data)
		setValue(next.value)
	}

	return (
		<>
			<div className="oracle-box" style={FONT_WRAP}>
				<LiveLineChart
					data={data}
					exaggerate
					lerpSpeed={0.12}
					margin={{ top: 16, right: 64, bottom: 40, left: 16 }}
					nowOffsetUnits={1}
					style={{ height: 260 }}
					value={value}
					window={LIVE_WINDOW_SECS}
				>
					<LiveLine
						dataKey="value"
						formatValue={formatUsd}
						pulse={false}
						stroke="var(--chart-line-primary)"
					/>
					<ChartTooltip showDatePill={false} />
					<LiveXAxis />
					<LiveYAxis formatValue={formatUsd} position="right" />
				</LiveLineChart>
			</div>
			<div className="oracle-controls">
				<button id="oracle-update" type="button" onClick={pushTick}>
					tick
				</button>
			</div>
		</>
	)
}
