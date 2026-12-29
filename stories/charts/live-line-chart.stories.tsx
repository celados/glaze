import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { LiveLineShell, liveLineTable } from '@celados/glaze/charts/live-line'
import { LiveLineChart } from '@celados/glaze/live-line-chart'
import { createMemo, createSignal, onCleanup } from 'solid-js'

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
	setOracleClock,
} from '../../verification/charts/oracle/fixtures/live-line'
import { ChartButton, ChartStage, OverlayBadge } from './chart-stage'

const SEED = liveLineSeed()
const MOMENTUM_SEED = liveLineMomentumSeed()

const MOMENTUM_COLORS = {
	up: '#10b981',
	down: '#ef4444',
	flat: '#a1a1aa',
} as const

const meta: Meta = {
	title: 'Charts/Live Line Chart',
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
			<ChartStage
				title="Live Stream"
				subtitle="Sliding time window with pulsing head, left y axis and custom tooltip."
				actions={<ChartButton label="Push sample" onClick={pushTick} />}
			>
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
			</ChartStage>
		)
	},
}

export const RightAxis: Story = {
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
			<ChartStage
				title="Right Axis and Exaggerated Domain"
				subtitle="Tight vertical range with right-aligned ticks and trailing offset."
				actions={<ChartButton label="Push sample" onClick={pushTick} />}
			>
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
			</ChartStage>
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
			<ChartStage
				title="Momentum Coloring and Pause"
				subtitle="Stroke adapts to trend direction; pause freezes the sliding clock."
				actions={
					<>
						<ChartButton label="Push sample" onClick={pushTick} />
						<ChartButton
							label={paused() ? 'Paused' : 'Pause'}
							pressed={paused()}
							onClick={() => setPaused((p) => !p)}
						/>
					</>
				}
			>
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
			</ChartStage>
		)
	},
}

export const Overlay: Story = {
	render: () => {
		onCleanup(setOracleClock(LIVE_BASE_MS))
		const [data, setData] = createSignal(MOMENTUM_SEED)
		const [value, setValue] = createSignal(
			MOMENTUM_SEED[MOMENTUM_SEED.length - 1]?.value ?? 0,
		)
		let tick = 0

		const pushTick = () => {
			tick += 1
			const next = liveLineMomentumAdvance(data(), tick)
			advanceOracleClock(next.nowMs)
			setData(next.data)
			setValue(next.value)
		}

		const table = createMemo(() =>
			liveLineTable({
				line: {
					dataKey: 'value',
					formatValue: formatUsd,
					momentumColors: MOMENTUM_COLORS,
					pulse: false,
				},
				tooltip: { showDatePill: false },
				xAxis: true,
				yAxis: { formatValue: formatUsd, position: 'left' },
			}),
		)

		return (
			<ChartStage
				title="Live Line Overlay"
				subtitle="Live trend momentum and scrubbed value via LiveLineShell overlay."
				actions={<ChartButton label="Push sample" onClick={pushTick} />}
			>
				<LiveLineShell
					data={data()}
					margin={{ top: 16, right: 16, bottom: 40, left: 56 }}
					style={{ height: 260 }}
					value={value()}
					window={LIVE_WINDOW_SECS}
					table={table()}
					overlay={(chart) => {
						const pt = () => chart.focusedPoint()
						return (
							<OverlayBadge
								label={pt() ? 'Scrubbed' : `Trend · ${chart.momentum()}`}
								value={formatUsd(pt()?.value ?? chart.value())}
							/>
						)
					}}
				/>
			</ChartStage>
		)
	},
}
