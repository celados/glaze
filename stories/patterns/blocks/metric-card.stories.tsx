import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { MetricCard } from '../../../patterns/blocks/metric-card'
import {
	sparklineOrders,
	sparklineRevenue,
	sparklineSyncedOrders,
	sparklineVisitors,
} from '../../../verification/charts/oracle/fixtures/sparkline'
import { previewStory } from '../../previews/preview-story'

const p = stylex.create({
	grid: {
		display: 'grid',
		width: '100%',
		maxWidth: 720,
		gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
		gap: 12,
	},
})

const meta = { title: 'Patterns/Blocks/Metric Card' } satisfies Meta

export default meta

/** Three independent KPI metric cards (area, line with end dot, bar) that update live on scrub. */
export const Default = previewStory(() => (
	<div {...stylex.props(p.grid)}>
		<MetricCard
			label="Revenue"
			data={sparklineRevenue}
			kind="area"
			color="var(--chart-1)"
		/>
		<MetricCard
			label="Visitors"
			data={sparklineVisitors}
			kind="line"
			color="var(--chart-2)"
			endDot
		/>
		<MetricCard
			label="Orders"
			data={sparklineOrders}
			kind="bar"
			color="var(--chart-3)"
		/>
	</div>
))

/** Three metric cards synchronized across the same hovered point index. */
export const Synced = previewStory(() => {
	const [hoverIndex, setHoverIndex] = createSignal<number | null>(null)
	return (
		<div {...stylex.props(p.grid)}>
			<MetricCard
				label="Revenue"
				data={sparklineRevenue}
				kind="area"
				color="var(--chart-1)"
				hoverIndex={hoverIndex()}
				onHoverChange={setHoverIndex}
			/>
			<MetricCard
				label="Visitors"
				data={sparklineVisitors}
				kind="line"
				color="var(--chart-2)"
				endDot
				hoverIndex={hoverIndex()}
				onHoverChange={setHoverIndex}
			/>
			<MetricCard
				label="Orders"
				data={sparklineSyncedOrders}
				kind="bar"
				color="var(--chart-3)"
				hoverIndex={hoverIndex()}
				onHoverChange={setHoverIndex}
			/>
		</div>
	)
})
