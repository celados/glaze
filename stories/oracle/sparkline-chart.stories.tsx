// Glaze side of the `sparkline-*` chart oracle cases (verification/charts/oracle/cases/sparkline.ts):
// identical data, sizes and options as verification/charts/oracle/effect-reference/main.ts, rendered
// through Glaze's SparklineChart. `bun run chart:oracle sparkline-` compares them.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import {
	SparklineChart,
	type SparklineChartProps,
	type SparklineDatum,
} from '@celados/glaze/sparkline-chart'
import { createSignal, Show } from 'solid-js'

import {
	sparklineOrders,
	sparklineOrdersUpdated,
	sparklineRevenue,
	sparklineRevenueUpdated,
	sparklineSyncedOrders,
	sparklineVisitors,
	sparklineVisitorsUpdated,
} from '../../verification/charts/oracle/fixtures/sparkline'

import '../../verification/charts/oracle/frame.css'

const meta: Meta = {
	title: 'Oracle/SparklineChart',
	parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj

function SparklineOracleCase(props: {
	readonly base: SparklineChartProps
	readonly updated?: readonly SparklineDatum[]
	readonly resizable?: boolean
}) {
	const [updated, setUpdated] = createSignal(false)
	const [narrow, setNarrow] = createSignal(false)
	const [replay, setReplay] = createSignal(0)
	const data = () =>
		updated() && props.updated ? props.updated : props.base.data

	return (
		<>
			<div class="oracle-box">
				<Show when={replay() + 1} keyed>
					{(_key) => (
						<Show
							when={props.resizable}
							fallback={<SparklineChart {...props.base} data={data()} />}
						>
							<div style={{ width: narrow() ? '360px' : '100%' }}>
								<SparklineChart {...props.base} data={data()} />
							</div>
						</Show>
					)}
				</Show>
			</div>
			<div class="oracle-controls">
				<button
					id="oracle-update"
					type="button"
					onClick={() => setUpdated((u) => !u)}
				>
					update
				</button>
				<button
					id="oracle-resize"
					type="button"
					onClick={() => setNarrow((n) => !n)}
				>
					resize
				</button>
				<button
					id="oracle-replay"
					type="button"
					onClick={() => setReplay((r) => r + 1)}
				>
					replay
				</button>
			</div>
		</>
	)
}

export const Area: Story = {
	render: () => (
		<SparklineOracleCase
			base={{
				id: 'revenue',
				ariaLabel: 'Revenue',
				kind: 'area',
				data: sparklineRevenue,
				color: 'var(--chart-1)',
				height: 40,
				yDomain: [2800, 6200],
			}}
			updated={sparklineRevenueUpdated}
		/>
	),
}

export const Line: Story = {
	render: () => (
		<SparklineOracleCase
			base={{
				id: 'visitors',
				ariaLabel: 'Visitors',
				kind: 'line',
				data: sparklineVisitors,
				color: 'var(--chart-2)',
				height: 40,
				endDot: true,
				yDomain: [1200, 2900],
			}}
			updated={sparklineVisitorsUpdated}
		/>
	),
}

export const Bar: Story = {
	render: () => (
		<SparklineOracleCase
			base={{
				id: 'orders',
				ariaLabel: 'Orders',
				kind: 'bar',
				data: sparklineOrders,
				color: 'var(--chart-3)',
				height: 40,
				yDomain: [0, 220],
			}}
			updated={sparklineOrdersUpdated}
		/>
	),
}

export const CrosshairSolid: Story = {
	render: () => (
		<SparklineOracleCase
			base={{
				id: 'crosshair-solid',
				ariaLabel: 'Crosshair solid',
				kind: 'line',
				data: sparklineRevenue,
				height: 48,
				crosshair: 'solid',
			}}
		/>
	),
}

export const CrosshairDashed: Story = {
	render: () => (
		<SparklineOracleCase
			base={{
				id: 'crosshair-dashed',
				ariaLabel: 'Crosshair dashed',
				kind: 'line',
				data: sparklineRevenue,
				height: 48,
				crosshair: 'dashed',
			}}
		/>
	),
}

export const CrosshairGradient: Story = {
	render: () => (
		<SparklineOracleCase
			base={{
				id: 'crosshair-gradient',
				ariaLabel: 'Crosshair gradient',
				kind: 'line',
				data: sparklineRevenue,
				height: 48,
				crosshair: 'gradient',
			}}
		/>
	),
}

export const CrosshairNone: Story = {
	render: () => (
		<SparklineOracleCase
			base={{
				id: 'crosshair-none',
				ariaLabel: 'No crosshair',
				kind: 'line',
				data: sparklineRevenue,
				height: 48,
				crosshair: false,
			}}
		/>
	),
}

export const HoverDefault: Story = {
	render: () => (
		<SparklineOracleCase
			base={{
				id: 'spring-default',
				ariaLabel: 'Default spring',
				kind: 'line',
				data: sparklineRevenue,
				height: 48,
			}}
		/>
	),
}

export const HoverSnappy: Story = {
	render: () => (
		<SparklineOracleCase
			base={{
				id: 'spring-snappy',
				ariaLabel: 'Snappy spring',
				kind: 'line',
				data: sparklineRevenue,
				height: 48,
				springConfig: { stiffness: 600, damping: 45 },
			}}
		/>
	),
}

export const HoverInstant: Story = {
	render: () => (
		<SparklineOracleCase
			base={{
				id: 'spring-instant',
				ariaLabel: 'No spring',
				kind: 'line',
				data: sparklineRevenue,
				height: 48,
				hoverTransition: false,
			}}
		/>
	),
}

export const Synced: Story = {
	render: () => {
		const [hoverIndex, setHoverIndex] = createSignal<number | null>(null)
		const [replay, setReplay] = createSignal(0)
		return (
			<>
				<div class="oracle-box">
					<Show when={replay() + 1} keyed>
						{(_key) => (
							<div
								data-gc-sparkline-group="synced"
								style={{
									display: 'flex',
									width: '100%',
									'flex-direction': 'column',
									gap: '12px',
								}}
							>
								<SparklineChart
									id="synced-revenue"
									ariaLabel="synced-revenue"
									kind="line"
									data={sparklineRevenue}
									color="var(--chart-1)"
									height={28}
									hoverIndex={hoverIndex()}
									onHoverChange={setHoverIndex}
								/>
								<SparklineChart
									id="synced-visitors"
									ariaLabel="synced-visitors"
									kind="line"
									data={sparklineVisitors}
									color="var(--chart-2)"
									height={28}
									hoverIndex={hoverIndex()}
									onHoverChange={setHoverIndex}
								/>
								<SparklineChart
									id="synced-orders"
									ariaLabel="synced-orders"
									kind="line"
									data={sparklineSyncedOrders}
									color="var(--chart-3)"
									height={28}
									hoverIndex={hoverIndex()}
									onHoverChange={setHoverIndex}
								/>
							</div>
						)}
					</Show>
				</div>
				<div class="oracle-controls">
					<button
						id="oracle-replay"
						type="button"
						onClick={() => setReplay((r) => r + 1)}
					>
						replay
					</button>
				</div>
			</>
		)
	},
}

export const Resize: Story = {
	render: () => (
		<SparklineOracleCase
			base={{
				id: 'resize-area',
				ariaLabel: 'Resizable revenue',
				kind: 'area',
				data: sparklineRevenue,
				color: 'var(--chart-1)',
				height: 40,
				yDomain: [2800, 6200],
			}}
			resizable
		/>
	),
}

export const ResizeHovered: Story = {
	render: () => {
		const [narrow, setNarrow] = createSignal(false)
		const [hoverIndex, setHoverIndex] = createSignal<number | null>(null)
		return (
			<>
				<div class="oracle-box">
					<div style={{ width: narrow() ? '360px' : '100%' }}>
						<SparklineChart
							id="resize-hovered"
							ariaLabel="Resizable hovered revenue"
							kind="area"
							data={sparklineRevenue}
							color="var(--chart-1)"
							height={40}
							yDomain={[2800, 6200]}
							hoverIndex={hoverIndex() === null ? null : 12}
							onHoverChange={setHoverIndex}
						/>
					</div>
				</div>
				<div class="oracle-controls">
					<button
						id="oracle-resize"
						type="button"
						onClick={() => setNarrow((n) => !n)}
					>
						resize
					</button>
				</div>
			</>
		)
	},
}

export const ControlledInitial: Story = {
	render: () => (
		<SparklineOracleCase
			base={{
				id: 'controlled-initial',
				ariaLabel: 'Controlled initial hover',
				kind: 'area',
				data: sparklineRevenue,
				color: 'var(--chart-1)',
				width: 400,
				height: 40,
				yDomain: [2800, 6200],
				hoverIndex: 5,
			}}
		/>
	),
}

export const ReducedMotion: Story = {
	render: () => (
		<SparklineOracleCase
			base={{
				id: 'reduced-area',
				ariaLabel: 'Reduced motion revenue',
				kind: 'area',
				data: sparklineRevenue,
				color: 'var(--chart-1)',
				height: 40,
				yDomain: [2800, 6200],
			}}
			updated={sparklineRevenueUpdated}
		/>
	),
}
