// Glaze side of the `live-line-*` chart oracle cases (verification/charts/oracle/cases/live-line.ts): the same data,
// deterministic clock and layers as the reference files, through Glaze's data props. `bun run chart:oracle live-line` compares them.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { LiveLineChart } from '@celados/glaze/live-line-chart'
import { createSignal, onCleanup } from 'solid-js'

import {
	advanceOracleClock,
	formatClockTime,
	formatUsd,
	LIVE_BASE_MS,
	LIVE_WINDOW_SECS,
	liveLineAdvance,
	liveLineMomentumAdvance,
	liveLineMomentumSeed,
	liveLineSeed,
	ORACLE_MONO_FONT,
	setOracleClock,
} from '../../verification/charts/oracle/fixtures/live-line'

import '../../verification/charts/oracle/frame.css'

const SEED = liveLineSeed()
const MOMENTUM_SEED = liveLineMomentumSeed()
const FONT_WRAP = {
	'--font-mono': ORACLE_MONO_FONT,
	'--radius': '8px',
	'-webkit-font-smoothing': 'antialiased',
} as const
const MOMENTUM_COLORS = {
	up: '#10b981',
	down: '#ef4444',
	flat: '#a1a1aa',
} as const

const meta: Meta = {
	title: 'Oracle/LiveLineChart',
	parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		onCleanup(setOracleClock(LIVE_BASE_MS))
		const [data, setData] = createSignal(SEED)
		const [value, setValue] = createSignal(SEED[SEED.length - 1]?.value ?? 0)
		let tick = 0

		const pushTick = () => {
			tick += 1
			const next = liveLineAdvance(data(), tick)
			advanceOracleClock(next.nowMs)
			setData(next.data)
			setValue(next.value)
		}

		return (
			<>
				<div class="oracle-box" style={FONT_WRAP}>
					<LiveLineChart
						data={data()}
						margin={{ top: 16, right: 16, bottom: 40, left: 56 }}
						style={{ height: 260 }}
						value={value()}
						window={LIVE_WINDOW_SECS}
						line={{
							dataKey: 'value',
							formatValue: formatUsd,
							stroke: 'var(--chart-line-primary)',
						}}
						tooltip={{
							showDatePill: false,
							content: (ctx) => {
								const date =
									ctx.point.date instanceof Date
										? ctx.point.date
										: new Date(LIVE_BASE_MS)
								const val =
									typeof ctx.point.value === 'number' ? ctx.point.value : 0
								return (
									<div style={{ padding: '10px 12px' }}>
										<div
											style={{
												'margin-bottom': '6px',
												'font-weight': '500',
												'font-size': '12px',
												'line-height': '16px',
												color: 'var(--chart-tooltip-foreground)',
												opacity: '0.6',
											}}
										>
											{formatClockTime(date)}
										</div>
										<div
											style={{
												display: 'flex',
												'align-items': 'center',
												gap: '8px',
												'font-size': '14px',
												'line-height': '20px',
											}}
										>
											<span style={{ color: 'var(--chart-tooltip-muted)' }}>
												Price
											</span>
											<span
												style={{
													'margin-left': 'auto',
													'font-weight': '500',
													color: 'var(--chart-tooltip-foreground)',
													'font-variant-numeric': 'tabular-nums',
												}}
											>
												{formatUsd(val)}
											</span>
										</div>
									</div>
								)
							},
						}}
						xAxis
						yAxis={{ formatValue: formatUsd, position: 'left' }}
					/>
				</div>
				<div class="oracle-controls">
					<button id="oracle-update" type="button" onClick={pushTick}>
						tick
					</button>
				</div>
			</>
		)
	},
}

export const Right: Story = {
	render: () => {
		onCleanup(setOracleClock(LIVE_BASE_MS))
		const [data, setData] = createSignal(SEED)
		const [value, setValue] = createSignal(SEED[SEED.length - 1]?.value ?? 0)
		let tick = 0

		const pushTick = () => {
			tick += 1
			const next = liveLineAdvance(data(), tick)
			advanceOracleClock(next.nowMs)
			setData(next.data)
			setValue(next.value)
		}

		return (
			<>
				<div class="oracle-box" style={FONT_WRAP}>
					<LiveLineChart
						data={data()}
						exaggerate
						lerpSpeed={0.12}
						margin={{ top: 16, right: 64, bottom: 40, left: 16 }}
						nowOffsetUnits={1}
						style={{ height: 260 }}
						value={value()}
						window={LIVE_WINDOW_SECS}
						line={{
							dataKey: 'value',
							formatValue: formatUsd,
							pulse: false,
							stroke: 'var(--chart-line-primary)',
						}}
						tooltip={{ showDatePill: false }}
						xAxis
						yAxis={{ formatValue: formatUsd, position: 'right' }}
					/>
				</div>
				<div class="oracle-controls">
					<button id="oracle-update" type="button" onClick={pushTick}>
						tick
					</button>
				</div>
			</>
		)
	},
}

export const Momentum: Story = {
	render: () => {
		onCleanup(setOracleClock(LIVE_BASE_MS))
		const [data, setData] = createSignal(MOMENTUM_SEED)
		const [value, setValue] = createSignal(
			MOMENTUM_SEED[MOMENTUM_SEED.length - 1]?.value ?? 0,
		)
		const [paused, setPaused] = createSignal(false)
		let tick = 0

		const pushTick = () => {
			tick += 1
			const next = liveLineMomentumAdvance(data(), tick)
			advanceOracleClock(next.nowMs)
			setData(next.data)
			setValue(next.value)
		}

		return (
			<>
				<div class="oracle-box" style={FONT_WRAP}>
					<LiveLineChart
						data={data()}
						margin={{ top: 16, right: 16, bottom: 40, left: 56 }}
						paused={paused()}
						style={{ height: 260 }}
						value={value()}
						window={LIVE_WINDOW_SECS}
						line={{
							dataKey: 'value',
							formatValue: formatUsd,
							momentumColors: MOMENTUM_COLORS,
							pulse: false,
						}}
						tooltip={{ showDatePill: false }}
						xAxis
						yAxis={{ formatValue: formatUsd, position: 'left' }}
					/>
				</div>
				<div class="oracle-controls">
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
	},
}
