'use client'
import type { CSSProperties } from 'react'

// Reference side of `live-line-default`: showcase/components/demos/liveline.tsx through the migrated JSX API,
// driven by a deterministic clock and `#oracle-update` clicks instead of `setInterval` / `Date.now()`.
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
	formatClockTime,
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

export default function LiveLineDefault() {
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
					margin={{ top: 16, right: 16, bottom: 40, left: 56 }}
					style={{ height: 260 }}
					value={value}
					window={LIVE_WINDOW_SECS}
				>
					<LiveLine
						dataKey="value"
						formatValue={formatUsd}
						stroke="var(--chart-line-primary)"
					/>
					<ChartTooltip
						content={({ point }) => {
							const date =
								point.date instanceof Date ? point.date : new Date(LIVE_BASE_MS)
							const val = typeof point.value === 'number' ? point.value : 0
							return (
								<div style={{ padding: '10px 12px' }}>
									<div
										style={{
											marginBottom: 6,
											fontWeight: 500,
											fontSize: 12,
											lineHeight: '16px',
											color: 'var(--chart-tooltip-foreground)',
											opacity: 0.6,
										}}
									>
										{formatClockTime(date)}
									</div>
									<div
										style={{
											display: 'flex',
											alignItems: 'center',
											gap: 8,
											fontSize: 14,
											lineHeight: '20px',
										}}
									>
										<span style={{ color: 'var(--chart-tooltip-muted)' }}>
											Price
										</span>
										<span
											style={{
												marginLeft: 'auto',
												fontWeight: 500,
												color: 'var(--chart-tooltip-foreground)',
												fontVariantNumeric: 'tabular-nums',
											}}
										>
											{formatUsd(val)}
										</span>
									</div>
								</div>
							)
						}}
						showDatePill={false}
					/>
					<LiveXAxis />
					<LiveYAxis formatValue={formatUsd} position="left" />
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
