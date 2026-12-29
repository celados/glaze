import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { SparklineShell } from '@celados/glaze/charts/sparkline'
import {
	SparklineChart,
	type SparklineCrosshair,
	type SparklineCurve,
	type SparklineDatum,
} from '@celados/glaze/sparkline-chart'
import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, createStore, For } from 'solid-js'

import {
	sparklineOrders,
	sparklineOrdersUpdated,
	sparklineRevenue,
	sparklineRevenueUpdated,
	sparklineSyncedOrders,
	sparklineVisitors,
	sparklineVisitorsUpdated,
} from '../../verification/charts/oracle/fixtures/sparkline'
import { ChartButton, ChartStage, OverlayBadge } from './chart-stage'

const compact = new Intl.NumberFormat('en', {
	notation: 'compact',
	maximumFractionDigits: 1,
})

const gapData: readonly SparklineDatum[] = sparklineRevenue.map((d, i) =>
	i === 9 || i === 10 ? { label: d.label, value: null } : d,
)

const s = stylex.create({
	grid3: {
		display: 'grid',
		width: '100%',
		gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
		gap: 24,
	},
	grid2: {
		display: 'grid',
		width: '100%',
		gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
		gap: 24,
	},
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		minWidth: 0,
	},
	stack: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		maxWidth: 480,
	},
	syncedRow: {
		display: 'grid',
		gridTemplateColumns: '5rem minmax(0, 1fr) 4rem',
		alignItems: 'center',
		gap: 12,
	},
	caption: {
		fontFamily: font.sans,
		fontSize: 12,
		lineHeight: '16px',
		color: colors.mutedForeground,
	},
	numRight: {
		fontFamily: font.sans,
		fontSize: 14,
		lineHeight: '20px',
		textAlign: 'right',
		fontVariantNumeric: 'tabular-nums',
		color: colors.foreground,
	},
	overlayWrap: {
		position: 'relative',
		width: '100%',
	},
})

const meta: Meta = {
	title: 'Charts/Sparkline Chart',
}

export default meta
type Story = StoryObj

export const Overview: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="Sparkline Kinds"
				subtitle="Area, line with resting end dot, and bar sparklines with animated data updates."
				actions={
					<ChartButton
						label="Updated dataset"
						pressed={updated()}
						onClick={() => setUpdated((u) => !u)}
					/>
				}
			>
				<div {...stylex.props(s.grid3)}>
					<div {...stylex.props(s.column)}>
						<span {...stylex.props(s.caption)}>Area (Revenue)</span>
						<SparklineChart
							ariaLabel="Revenue"
							kind="area"
							data={updated() ? sparklineRevenueUpdated : sparklineRevenue}
							color="var(--chart-1)"
							height={44}
							yDomain={[2800, 6200]}
						/>
					</div>
					<div {...stylex.props(s.column)}>
						<span {...stylex.props(s.caption)}>Line + End Dot (Visitors)</span>
						<SparklineChart
							ariaLabel="Visitors"
							kind="line"
							data={updated() ? sparklineVisitorsUpdated : sparklineVisitors}
							color="var(--chart-2)"
							height={44}
							endDot
							yDomain={[1200, 2900]}
						/>
					</div>
					<div {...stylex.props(s.column)}>
						<span {...stylex.props(s.caption)}>Bar (Orders)</span>
						<SparklineChart
							ariaLabel="Orders"
							kind="bar"
							data={updated() ? sparklineOrdersUpdated : sparklineOrders}
							color="var(--chart-3)"
							height={44}
							yDomain={[0, 220]}
						/>
					</div>
				</div>
			</ChartStage>
		)
	},
}

export const CrosshairStyles: Story = {
	render: () => {
		const styles: readonly {
			readonly label: string
			readonly value: SparklineCrosshair
		}[] = [
			{ label: 'Dashed (default)', value: 'dashed' },
			{ label: 'Solid', value: 'solid' },
			{ label: 'Gradient', value: 'gradient' },
			{ label: 'Hidden (false)', value: false },
		]
		return (
			<ChartStage
				title="Crosshair Variants"
				subtitle="Hover or focus each sparkline to compare vertical guide styles."
			>
				<div {...stylex.props(s.grid2)}>
					<For each={styles}>
						{(item) => (
							<div {...stylex.props(s.column)}>
								<span {...stylex.props(s.caption)}>{item.label}</span>
								<SparklineChart
									ariaLabel={item.label}
									kind="line"
									data={sparklineRevenue}
									height={48}
									crosshair={item.value}
								/>
							</div>
						)}
					</For>
				</div>
			</ChartStage>
		)
	},
}

export const HoverFeel: Story = {
	render: () => (
		<ChartStage
			title="Hover Motion Feel"
			subtitle="Default spring (300 / 30), snappy spring (600 / 45), and instant jumps."
		>
			<div {...stylex.props(s.grid3)}>
				<div {...stylex.props(s.column)}>
					<span {...stylex.props(s.caption)}>Spring (default)</span>
					<SparklineChart
						ariaLabel="Spring default"
						kind="line"
						data={sparklineRevenue}
						height={48}
					/>
				</div>
				<div {...stylex.props(s.column)}>
					<span {...stylex.props(s.caption)}>Snappy (600 / 45)</span>
					<SparklineChart
						ariaLabel="Snappy spring"
						kind="line"
						data={sparklineRevenue}
						height={48}
						springConfig={{ stiffness: 600, damping: 45 }}
					/>
				</div>
				<div {...stylex.props(s.column)}>
					<span {...stylex.props(s.caption)}>No spring</span>
					<SparklineChart
						ariaLabel="No spring"
						kind="line"
						data={sparklineRevenue}
						height={48}
						hoverTransition={false}
					/>
				</div>
			</div>
		</ChartStage>
	),
}

export const SyncedGroup: Story = {
	render: () => {
		const [hoverIndex, setHoverIndex] = createSignal<number | null>(null)
		const rows = [
			{ label: 'Revenue', data: sparklineRevenue, color: 'var(--chart-1)' },
			{ label: 'Visitors', data: sparklineVisitors, color: 'var(--chart-2)' },
			{
				label: 'Orders',
				data: sparklineSyncedOrders,
				color: 'var(--chart-3)',
			},
		] as const
		return (
			<ChartStage
				title="Synchronized Sparklines"
				subtitle="Controlled hoverIndex keeps multiple series aligned while scrubbing."
				narrow
			>
				<div {...stylex.props(s.stack)}>
					<For each={rows}>
						{(row) => (
							<div {...stylex.props(s.syncedRow)}>
								<span {...stylex.props(s.caption)}>{row.label}</span>
								<SparklineChart
									ariaLabel={row.label}
									kind="line"
									data={row.data}
									color={row.color}
									height={28}
									hoverIndex={hoverIndex()}
									onHoverChange={setHoverIndex}
								/>
								<span {...stylex.props(s.numRight)}>
									{compact.format(
										row.data[hoverIndex() ?? row.data.length - 1]?.value ?? 0,
									)}
								</span>
							</div>
						)}
					</For>
				</div>
			</ChartStage>
		)
	},
}

export const CurvesAndFill: Story = {
	render: () => {
		const curves: readonly SparklineCurve[] = [
			'monotone',
			'linear',
			'natural',
			'step',
		]
		return (
			<ChartStage
				title="Curves & Fill Modes"
				subtitle="d3-shape curve interpolation and solid vs. gradient area fills."
			>
				<div {...stylex.props(s.grid2)}>
					<For each={curves}>
						{(curve, index) => (
							<div {...stylex.props(s.column)}>
								<span {...stylex.props(s.caption)}>
									{`${curve} · ${index() % 2 === 0 ? 'gradient' : 'solid'}`}
								</span>
								<SparklineChart
									ariaLabel={`${curve} curve`}
									kind="area"
									curve={curve}
									fill={index() % 2 === 0 ? 'gradient' : 'solid'}
									fillOpacity={index() % 2 === 0 ? 0.3 : 0.16}
									data={sparklineRevenue}
									color="var(--chart-1)"
									height={44}
								/>
							</div>
						)}
					</For>
				</div>
			</ChartStage>
		)
	},
}

export const ResizeAndGaps: Story = {
	render: () => {
		const [narrow, setNarrow] = createSignal(false)
		return (
			<ChartStage
				title="Responsive Resize & Null Gaps"
				subtitle="Width follows ResizeObserver cleanly; null values break the path without dropping points."
				actions={
					<ChartButton
						label="Narrow (320px)"
						pressed={narrow()}
						onClick={() => setNarrow((n) => !n)}
					/>
				}
			>
				<div style={{ width: narrow() ? '320px' : '100%' }}>
					<SparklineChart
						ariaLabel="Revenue with missing days"
						kind="area"
						data={gapData}
						color="var(--chart-1)"
						height={48}
					/>
				</div>
			</ChartStage>
		)
	},
}

export const Overlay: Story = {
	render: () => (
		<ChartStage
			title="SparklineShell Overlay"
			subtitle="Custom hovered point readout composed through SparklineShell's reactive overlay."
			narrow
		>
			<div {...stylex.props(s.overlayWrap)}>
				<SparklineShell
					ariaLabel="Revenue with overlay"
					kind="area"
					data={sparklineRevenue}
					color="var(--chart-1)"
					height={88}
					padding={{ top: 38, right: 4, bottom: 4, left: 4 }}
					overlay={(chart) => {
						const datum = () => chart.hoveredDatum()
						const latest = () => chart.data().at(-1)
						const shown = () => datum() ?? latest()
						return (
							<OverlayBadge
								label={shown()?.label ?? 'Revenue'}
								value={
									shown()?.value != null ? compact.format(shown()!.value!) : '—'
								}
							/>
						)
					}}
				/>
			</div>
		</ChartStage>
	),
}

export const ControlledState: Story = {
	render: () => {
		const [showDot, setShowDot] = createSignal(false)
		const [hoverIndex, setHoverIndex] = createSignal<number>(1)
		const [store, setStore] = createStore({
			data: [
				{ label: 'Point A', value: 0 },
				{ label: 'Point B', value: 100 },
				{ label: 'Point C', value: 50 },
			],
			springConfig: { stiffness: 300, damping: 30 },
		})
		const [snappy, setSnappy] = createSignal(false)
		const toggleValue = () => {
			setStore((draft) => {
				const item = draft.data[1]
				if (item) item.value = item.value === 100 ? 0 : 100
			})
		}
		const toggleSpring = () => {
			const next = !snappy()
			setSnappy(next)
			setStore((draft) => {
				draft.springConfig.stiffness = next ? 1200 : 300
				draft.springConfig.damping = next ? 60 : 30
			})
		}
		return (
			<ChartStage
				title="Controlled Store, Dot & String Overlay"
				subtitle="Exercises in-place Solid store mutations, dot mounting while hovered, dynamic springConfig retuning, and string-returning overlays."
				narrow
				actions={
					<>
						<ChartButton
							label="Show dot"
							pressed={showDot()}
							onClick={() => setShowDot((d) => !d)}
						/>
						<ChartButton
							label="Flip middle point"
							pressed={store.data[1]?.value === 0}
							onClick={toggleValue}
						/>
						<ChartButton
							label="Snappy spring"
							pressed={snappy()}
							onClick={toggleSpring}
						/>
						<ChartButton
							label="Move to Point C"
							pressed={hoverIndex() === 2}
							onClick={() => setHoverIndex((i) => (i === 1 ? 2 : 1))}
						/>
					</>
				}
			>
				<div {...stylex.props(s.stack)}>
					<SparklineChart
						ariaLabel="Controlled store sparkline"
						kind="line"
						data={store.data}
						width={200}
						height={40}
						padding={4}
						yDomain={[0, 100]}
						dot={showDot()}
						hoverIndex={hoverIndex()}
						springConfig={store.springConfig}
						animate={false}
					/>
					<div {...stylex.props(s.column)}>
						<span {...stylex.props(s.caption)}>String-returning overlay</span>
						<SparklineShell
							ariaLabel="String overlay sparkline"
							kind="line"
							data={sparklineRevenue}
							height={44}
							animate={false}
							overlay={(chart) => chart.hoveredDatum()?.label ?? 'idle'}
						/>
					</div>
				</div>
			</ChartStage>
		)
	},
}
