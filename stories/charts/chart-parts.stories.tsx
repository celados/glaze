import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { LineChart } from '@celados/glaze/line-chart'

import { BarLoadingSkeleton } from '../../src/charts/loading/bar-skeleton'
import {
	TooltipBox,
	TooltipContent,
} from '../../src/charts/tooltip/tooltip-primitives'

import '../../src/chart.css'

export default {
	title: 'Charts/Chart parts',
	parameters: { layout: 'centered' },
} satisfies Meta

const markerData = [18, 31, 27].map((requests, index) => ({
	date: Date.UTC(2024, 0, index + 1),
	requests,
}))

export const SeriesPointMarker: StoryObj = {
	render: () => (
		<div style={{ width: 'min(360px, 85vw)' }}>
			<LineChart
				data={markerData}
				xDomain={[
					new Date(Date.UTC(2023, 11, 31)),
					new Date(Date.UTC(2024, 0, 4)),
				]}
				lines={[
					{
						dataKey: 'requests',
						stroke: 'var(--chart-1)',
						fadeEdges: false,
						showMarkers: true,
						markers: { radius: 6 },
					},
				]}
				ariaLabel="Request point markers"
				xAxis
			/>
		</div>
	),
}

export const TooltipPanel: StoryObj = {
	name: 'Tooltip box',
	render: () => (
		<TooltipBox
			panelStyle={{
				border: '1px solid light-dark(#dedede, #454545)',
				borderRadius: 8,
				color: 'CanvasText',
				backgroundColor: 'Canvas',
				'--chart-tooltip-muted': 'light-dark(#737373, #a3a3a3)',
			}}
		>
			<TooltipContent
				title="January 2"
				rows={[
					{ color: 'oklch(69.6% 0.17 162.48)', label: 'Requests', value: 31 },
				]}
			/>
		</TooltipBox>
	),
}

export const BarSkeleton: StoryObj = {
	render: () => (
		<svg
			width="320"
			height="130"
			viewBox="0 0 320 130"
			role="img"
			aria-label="Loading bars"
			data-ready=""
		>
			<BarLoadingSkeleton
				innerWidth={320}
				innerHeight={130}
				barCount={8}
				durationSeconds={4}
				fill="CanvasText"
			/>
		</svg>
	),
}
