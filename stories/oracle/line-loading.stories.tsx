// Glaze side of the `line-loading-*` chart oracle cases (verification/charts/oracle/cases/line-loading.ts).
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { LineChart } from '@celados/glaze/line-chart'
import { LineChartLoading } from '@celados/glaze/line-chart-loading'
import { createSignal } from 'solid-js'

import { areaRows } from '../../verification/charts/oracle/fixtures/area'
import { docsMarkers } from '../../verification/charts/oracle/fixtures/line'

import '../../verification/charts/oracle/frame.css'

const ROWS = areaRows()

const meta: Meta = {
	title: 'Oracle/LineChartLoading',
	parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj

const NEXT = { a: 'b', b: 'c', c: 'a' } as const

// Back to loading, the pulse and the sweep start at the flip and never settle: freeze the moment the host shows the loading look.
const freezeWhenLoading = (freeze: () => void): void => {
	const tick = (): void => {
		if (document.querySelector('[data-gc-status="loading"]')) freeze()
		else requestAnimationFrame(tick)
	}
	requestAnimationFrame(tick)
}

const statusStory = (loadingStyle: 'pulse' | 'sweep'): Story => ({
	render: () => {
		const [loading, setLoading] = createSignal(true)
		const [freeze, setFreeze] = createSignal<'a' | 'b' | 'c' | undefined>('a')
		return (
			<>
				<div class="oracle-box" data-freeze={freeze()}>
					<LineChart
						data={ROWS}
						aspectRatio="2/1"
						status={loading() ? 'loading' : 'ready'}
						grid={{ horizontal: true }}
						lines={[
							{
								dataKey: 'revenue',
								stroke: 'var(--chart-line-primary)',
								loadingStyle,
							},
							{
								dataKey: 'costs',
								stroke: 'var(--chart-line-secondary)',
								loadingStyle,
							},
						]}
						xAxis
						tooltip
						chartMarkers={[{ items: docsMarkers() }]}
					/>
				</div>
				<div class="oracle-controls">
					<button
						id="oracle-freeze"
						type="button"
						onClick={() => setFreeze((f) => (f ? NEXT[f] : 'a'))}
					>
						freeze
					</button>
					<button
						id="oracle-toggle"
						type="button"
						onClick={() => {
							setFreeze(undefined)
							const next = !loading()
							setLoading(next)
							if (next) freezeWhenLoading(() => setFreeze('a'))
						}}
					>
						toggle
					</button>
				</div>
			</>
		)
	},
})

const componentStory = (loadingStyle: 'pulse' | 'sweep'): Story => ({
	render: () => {
		const [freeze, setFreeze] = createSignal<'a' | 'b' | 'c'>('a')
		return (
			<>
				<div class="oracle-box" data-freeze={freeze()}>
					<LineChartLoading aspectRatio="2/1" loadingStyle={loadingStyle} />
				</div>
				<div class="oracle-controls">
					<button
						id="oracle-freeze"
						type="button"
						onClick={() => setFreeze((f) => NEXT[f])}
					>
						freeze
					</button>
				</div>
			</>
		)
	},
})

export const Pulse: Story = statusStory('pulse')
export const Sweep: Story = statusStory('sweep')
export const ComponentPulse: Story = componentStory('pulse')
export const ComponentSweep: Story = componentStory('sweep')
