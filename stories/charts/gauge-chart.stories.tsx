import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { GaugeShell } from '@celados/glaze/charts/gauge'
import { GaugeChart } from '@celados/glaze/gauge-chart'
import { createSignal } from 'solid-js'

import { gaugeDocs } from '../../verification/charts/oracle/fixtures/polar'
import { ChartButton, ChartStage, OverlayBadge } from './chart-stage'

const meta: Meta = {
	title: 'Charts/Gauge Chart',
}

export default meta
type Story = StoryObj

export const Arc: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="Arc Gauge"
				subtitle="Radial notch gauge with animated center metric."
				narrow
				actions={
					<ChartButton
						label="Lower value"
						pressed={updated()}
						onClick={() => setUpdated((u) => !u)}
					/>
				}
			>
				<GaugeChart
					centerValue={updated() ? 513_000 : gaugeDocs.centerValue}
					defaultLabel={gaugeDocs.defaultLabel}
					formatOptions={gaugeDocs.formatOptions}
					inactiveFillOpacity={gaugeDocs.inactiveFillOpacity}
					spacing={gaugeDocs.spacing}
					value={updated() ? 31 : gaugeDocs.value}
				/>
			</ChartStage>
		)
	},
}

export const Linear: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="Linear Gauge"
				subtitle="Horizontal notched track with gradient fill."
				narrow
				actions={
					<ChartButton
						label="Lower value"
						pressed={updated()}
						onClick={() => setUpdated((u) => !u)}
					/>
				}
			>
				<div style={{ padding: '16px 0' }}>
					<GaugeChart
						inactiveFillOpacity={0.4}
						notchCornerRadius={3}
						notchLengthPercent={38}
						orientation="linear"
						spacing={0}
						totalNotches={72}
						useGradient
						value={updated() ? 35 : 72}
						width={480}
					/>
				</div>
			</ChartStage>
		)
	},
}

export const LinearLabel: Story = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		return (
			<ChartStage
				title="Linear Gauge with Label"
				subtitle="Notched track paired with a bottom-centered formatted readout."
				narrow
				actions={
					<ChartButton
						label="Lower value"
						pressed={updated()}
						onClick={() => setUpdated((u) => !u)}
					/>
				}
			>
				<div style={{ padding: '16px 0' }}>
					<GaugeChart
						centerValue={updated() ? 513_000 : gaugeDocs.centerValue}
						defaultLabel={gaugeDocs.defaultLabel}
						formatOptions={gaugeDocs.formatOptions}
						inactiveFillOpacity={0.4}
						labelAlign="center"
						labelPlacement="bottom"
						notchCornerRadius={3}
						orientation="linear"
						spacing={0}
						totalNotches={72}
						useGradient
						value={updated() ? 35 : 72}
						width={480}
					/>
				</div>
			</ChartStage>
		)
	},
}

export const Overlay: Story = {
	render: () => {
		const [val, setVal] = createSignal(gaugeDocs.value)
		return (
			<ChartStage
				title="Gauge Overlay"
				subtitle="Live lit-notch readout rendered through GaugeShell overlay."
				narrow
				actions={
					<>
						<ChartButton
							label="35%"
							pressed={val() === 35}
							onClick={() => setVal(35)}
						/>
						<ChartButton
							label="72%"
							pressed={val() === gaugeDocs.value}
							onClick={() => setVal(gaugeDocs.value)}
						/>
						<ChartButton
							label="94%"
							pressed={val() === 94}
							onClick={() => setVal(94)}
						/>
					</>
				}
			>
				<GaugeShell
					centerValue={Math.round((val() / 100) * 1_200_000)}
					defaultLabel={gaugeDocs.defaultLabel}
					formatOptions={gaugeDocs.formatOptions}
					inactiveFillOpacity={gaugeDocs.inactiveFillOpacity}
					spacing={gaugeDocs.spacing}
					value={val()}
					overlay={(chart) => (
						<OverlayBadge
							label="Notches"
							value={`${chart.activeNotches()} / ${chart.totalNotches()}`}
						/>
					)}
				/>
			</ChartStage>
		)
	},
}
