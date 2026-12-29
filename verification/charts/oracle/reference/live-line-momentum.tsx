'use client'
import type { CSSProperties } from 'react'

// Reference side of `live-line-momentum`: momentum colors + `paused` toggle + live updates, verifying both host attributes/CSS vars and momentum color switches.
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
	liveLineMomentumAdvance,
	liveLineMomentumSeed,
	ORACLE_MONO_FONT,
	setOracleClock,
} from '../fixtures/live-line'

const SEED = liveLineMomentumSeed()
const FONT_WRAP = {
	'--font-mono': ORACLE_MONO_FONT,
	'--radius': '8px',
	WebkitFontSmoothing: 'antialiased',
} as CSSProperties
const MOMENTUM_COLORS = {
	up: '#10b981',
	down: '#ef4444',
	flat: '#a1a1aa',
}

export default function LiveLineMomentum() {
	const restoreRef = useRef<(() => void) | null>(null)
	if (restoreRef.current === null) {
		restoreRef.current = setOracleClock(LIVE_BASE_MS)
	}
	useEffect(() => () => restoreRef.current?.(), [])

	const [data, setData] = useState(SEED)
	const [value, setValue] = useState(SEED[SEED.length - 1]?.value ?? 0)
	const [paused, setPaused] = useState(false)
	const tickRef = useRef(0)

	const pushTick = () => {
		tickRef.current += 1
		const next = liveLineMomentumAdvance(data, tickRef.current)
		advanceOracleClock(next.nowMs)
		setData(next.data)
		setValue(next.value)
	}

	return (
		<>
			<div className="oracle-box" style={FONT_WRAP}>
				<LiveLineChart
					data={data}
					margin={{ top: 16, right: 16, bottom: 40, left: 56 }}
					paused={paused}
					style={{ height: 260 }}
					value={value}
					window={LIVE_WINDOW_SECS}
				>
					<LiveLine
						dataKey="value"
						formatValue={formatUsd}
						momentumColors={MOMENTUM_COLORS}
						pulse={false}
					/>
					<ChartTooltip showDatePill={false} />
					<LiveXAxis />
					<LiveYAxis formatValue={formatUsd} position="left" />
				</LiveLineChart>
			</div>
			<div className="oracle-controls">
				<button id="oracle-update" type="button" onClick={pushTick}>
					tick
				</button>
				<button
					id="oracle-pause"
					type="button"
					onClick={() => setPaused((p) => !p)}
				>
					pause
				</button>
			</div>
		</>
	)
}
