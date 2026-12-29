import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { SunburstShell, sunburstTable } from '@celados/glaze/charts/sunburst'
import { SunburstChart } from '@celados/glaze/sunburst-chart'
import { createMemo, createSignal } from 'solid-js'

import {
	sunburstCompactData,
	sunburstData,
} from '../../verification/charts/oracle/fixtures/sunburst'
import { ChartButton, ChartStage, OverlayBadge } from './chart-stage'

const DATA = sunburstData()
const COMPACT = sunburstCompactData()

const meta: Meta = {
	title: 'Charts/Sunburst Chart',
}

export default meta
type Story = StoryObj

export const Default: Story = {
	render: () => {
		const [focusId, setFocusId] = createSignal(DATA.name)
		return (
			<ChartStage
				title="Hierarchical Sunburst"
				subtitle="Click any segment to drill down; click the center hub to zoom out."
				narrow
				centered
				actions={
					<ChartButton
						label="Reset zoom"
						pressed={focusId() === DATA.name}
						onClick={() => setFocusId(DATA.name)}
					/>
				}
			>
				<SunburstChart
					center
					data={DATA}
					focusId={focusId()}
					hint
					labels
					onFocusChange={setFocusId}
					size={440}
				/>
			</ChartStage>
		)
	},
}

export const Compact: Story = {
	render: () => (
		<ChartStage
			title="Compact Sunburst"
			subtitle="Minimal hierarchy with center metric only."
			narrow
			centered
		>
			<SunburstChart center data={COMPACT} size={360} />
		</ChartStage>
	),
}

export const Overlay: Story = {
	render: () => {
		const table = createMemo(() =>
			sunburstTable({ center: true, labels: true }),
		)
		return (
			<ChartStage
				title="Sunburst Overlay"
				subtitle="Live focus path and hovered arc via SunburstShell overlay."
				narrow
				centered
			>
				<SunburstShell
					data={DATA}
					size={420}
					table={table()}
					overlay={(chart) => {
						const arc = () => chart.hoveredArc()
						return (
							<OverlayBadge
								label={arc() ? 'Segment' : 'Focus'}
								value={
									arc()
										? `${arc()!.name} · ${arc()!.value.toLocaleString('en-US')}`
										: (chart.focus()?.name ?? chart.rootId())
								}
								position="bottom"
							/>
						)
					}}
				/>
			</ChartStage>
		)
	},
}
