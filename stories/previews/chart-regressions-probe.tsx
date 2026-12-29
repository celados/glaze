import { createRoot, createSignal, flush } from 'solid-js'

import { createBrush } from '../../src/charts/cartesian/use-brush'
import { createDataUpdateStep } from '../../src/charts/cartesian/use-data-update-step'
import { HeatmapShell, heatmapTable } from '../../src/charts/heatmap'
import { HeatmapInteractionBoundary } from '../../src/charts/heatmap/context'
import { useLiveFrame } from '../../src/charts/live-line/live-frame-build'
import { LineChart } from '../../src/components/line-chart'
import { LiveLineChart } from '../../src/components/live-line-chart'
import { PieChart } from '../../src/components/pie-chart'
import { heatmapData } from '../../verification/charts/oracle/fixtures/heatmap'
import { lineRows } from '../../verification/charts/oracle/fixtures/line'
import { pieData } from '../../verification/charts/oracle/fixtures/polar'
import { ChartButton } from '../charts/chart-stage'
import { Readout } from '../fluid/input-story'

function probeBrush() {
	const run = createRoot((dispose) => {
		const [data, setData] = createSignal([
			{ x: 0, y: 1 },
			{ x: 1000, y: 2 },
		])
		const table = new Map([['brush', [{}]]])
		const brush = createBrush({
			data,
			table: () => table,
			xDataKey: () => 'x',
			plot: () => null,
		})
		return () => {
			brush
				.brush()
				?.onChange({ start: new Date(300), end: new Date(700) }, 'commit')
			flush()
			setData([
				{ x: 0, y: 3 },
				{ x: 1000, y: 4 },
			])
			flush()
			const range = brush.brush()?.range
			dispose()
			return [range?.start.getTime(), range?.end.getTime()]
		}
	})
	return run()
}

function probeSnap() {
	const frames = new Map<number, FrameRequestCallback>()
	const request = window.requestAnimationFrame
	const cancel = window.cancelAnimationFrame
	let id = 0
	window.requestAnimationFrame = (cb) => {
		frames.set(++id, cb)
		return id
	}
	window.cancelAnimationFrame = (frame) => {
		frames.delete(frame)
	}
	try {
		const run = createRoot((dispose) => {
			const [data, setData] = createSignal([{ y: 1 }])
			const update = createDataUpdateStep(() => ({ data: data(), deps: [] }))
			return () => {
				const y = { axis: [0, 10] as const }
				update.settle(update.sequence(), { domains: { y }, targetY: y })
				setData([{ y: 2 }])
				flush()
				update.settle(update.sequence(), { domains: { y }, targetY: y })
				setData([{ y: 3 }])
				flush()
				const replaced = frames.size
				update.settle(update.sequence(), {
					domains: { y },
					targetY: { axis: [0, 20] },
				})
				for (const [frame, cb] of frames) {
					frames.delete(frame)
					cb(0)
				}
				flush()
				const step = update.sequence().step
				setData([{ y: 4 }])
				flush()
				update.settle(update.sequence(), { domains: { y }, targetY: y })
				dispose()
				return { replaced, step, pendingAfterDispose: frames.size }
			}
		})
		return run()
	} finally {
		window.requestAnimationFrame = request
		window.cancelAnimationFrame = cancel
	}
}

function probePausedFrame() {
	return createRoot((dispose) => {
		const { frame, state } = useLiveFrame(() => ({
			width: 320,
			data: [
				{ time: 1, value: 3 },
				{ time: 2, value: 7 },
			],
			value: 7,
			dataKey: 'value',
			top: 0,
			windowSecs: 10,
			exaggerate: false,
			lerpSpeed: 0.2,
			paused: true,
			pxPerMs: 0.03,
			plotWidth: 300,
			stepSecs: 1,
			innerHeight: 150,
			minGap: 20,
			plotRight: 300,
			rollEdge: 300,
		}))
		const latest = frame()?.rows.at(-1)?.v
		const rolling = state.current.roll !== null
		dispose()
		return { latest, rolling }
	})
}

export type ChartProbeKind = 'hooks' | 'pie' | 'markers' | 'heatmap' | 'paused'

export function ChartRegressionsProbe(props: { kind: ChartProbeKind }) {
	const rows = lineRows()
	const pie = pieData()
	const now = Date.now() / 1000
	const samples = [
		{ time: now - 2, value: 3 },
		{ time: now - 1, value: 7 },
	]
	const heatmap = heatmapData(10)
	const table = heatmapTable({ cells: true })
	const markerDate = rows[5]?.date ?? new Date()
	const [enabled, setEnabled] = createSignal(false)
	const [clicked, setClicked] = createSignal(false)
	const [result, setResult] = createSignal('')
	return (
		<div style={{ width: '560px' }}>
			{props.kind === 'hooks' ? (
				<>
					<ChartButton
						label="Probe brush"
						onClick={() => setResult(JSON.stringify(probeBrush()))}
					/>
					<ChartButton
						label="Probe snap"
						onClick={() => setResult(JSON.stringify(probeSnap()))}
					/>
					<ChartButton
						label="Probe paused frame"
						onClick={() => setResult(JSON.stringify(probePausedFrame()))}
					/>
					<Readout name="chart-probe">{result()}</Readout>
				</>
			) : null}
			{props.kind === 'pie' || props.kind === 'markers' ? (
				<ChartButton label="Enable" onClick={() => setEnabled(true)} />
			) : null}
			{props.kind === 'paused' ? (
				<LiveLineChart
					data={samples}
					value={7}
					style={{ height: 200 }}
					paused
					yAxis
				/>
			) : null}
			{props.kind === 'pie' ? (
				<PieChart data={pie} size={enabled() ? undefined : 240} />
			) : null}
			{props.kind === 'markers' ? (
				<LineChart
					data={rows}
					lines={[{ dataKey: 'users' }]}
					markerGroups={
						enabled()
							? [
									{
										forceOpen: true,
										markers: [
											{
												date: markerDate,
												icon: '★',
												title: 'Release',
												onClick: () => setClicked(true),
											},
											{ date: markerDate, icon: '○', title: 'Follow-up' },
										],
									},
								]
							: undefined
					}
				/>
			) : null}
			{clicked() ? <span>Marker clicked</span> : null}
			{props.kind === 'heatmap' ? (
				<HeatmapShell
					data={heatmap}
					layout="fluid"
					table={table}
					overlay={() => (
						<HeatmapInteractionBoundary>
							Overlay boundary
						</HeatmapInteractionBoundary>
					)}
				/>
			) : null}
		</div>
	)
}
