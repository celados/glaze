// Chart demos that the e2e specs drive. The chart oracle's `guides` cases (verification/charts/oracle/cases/guides.ts)
// also render these stories, so their frame stays the oracle's `.oracle-box`.
import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { AreaChart } from '@celados/glaze/area-chart'
import { BarChart } from '@celados/glaze/bar-chart'
import { ComposedChart } from '@celados/glaze/composed-chart'
import { LineChart } from '@celados/glaze/line-chart'

import {
	type LineGuideScenario,
	lineGuideScenarios,
	composedGuideRows,
	composedGuideOptions,
	guideOptions,
	guideRows,
	barGuideOptions,
	barGuideRows,
} from '../../verification/charts/oracle/fixtures/guides'

import '../../verification/charts/oracle/frame.css'

export default {
	title: 'Charts/ChartGuides',
	parameters: { layout: 'fullscreen' },
} satisfies Meta

export const Line: StoryObj = {
	render: () => (
		<div class="oracle-box">
			<LineChart
				{...guideOptions}
				data={guideRows}
				lines={[{ dataKey: 'value', strokeWidth: 2 }]}
				ariaLabel="Release progress"
				xAxis
				tooltip={{ showDatePill: false }}
			/>
		</div>
	),
}

export const Area: StoryObj = {
	render: () => (
		<div class="oracle-box">
			<AreaChart
				{...guideOptions}
				data={guideRows}
				areas={[{ dataKey: 'value', strokeWidth: 2, fillOpacity: 0.3 }]}
				ariaLabel="Release progress area"
				xAxis
				tooltip={{ showDatePill: false }}
			/>
		</div>
	),
}

export const Composed: StoryObj = {
	render: () => (
		<div class="oracle-box">
			<ComposedChart
				{...guideOptions}
				data={guideRows}
				lines={[{ dataKey: 'value', strokeWidth: 2 }]}
				bars={[{ dataKey: 'low', fill: 'var(--chart-3)' }]}
				maxBarSize={24}
				ariaLabel="Composed release progress"
				xAxis
				tooltip={{ showDatePill: false }}
			/>
		</div>
	),
}

export const Bar: StoryObj = {
	render: () => (
		<div class="oracle-box">
			<BarChart
				{...barGuideOptions}
				data={barGuideRows}
				xDataKey="day"
				bars={[{ dataKey: 'value', fill: 'var(--chart-line-primary)' }]}
				ariaLabel="Daily progress"
				tooltip
			/>
		</div>
	),
}

function lineScenario(name: LineGuideScenario): StoryObj {
	return {
		render: () => {
			const scenario = lineGuideScenarios[name]
			const xDomain: [Date, Date] | undefined =
				'xDomain' in scenario
					? [new Date(scenario.xDomain[0]), new Date(scenario.xDomain[1])]
					: undefined
			return (
				<div class="oracle-box">
					<LineChart
						{...scenario}
						xDomain={xDomain}
						ariaLabel="Release progress"
						lines={
							name === 'band-standalone'
								? []
								: [{ dataKey: 'value', strokeWidth: 2 }]
						}
						xAxis
						tooltip={{ showDatePill: false }}
					/>
				</div>
			)
		},
	}
}

export const BandInteraction = lineScenario('band-interaction')
export const BandStandalone = lineScenario('band-standalone')
export const BandVariants = lineScenario('band-variants')
export const DeadlineEdges = lineScenario('deadline-edges')
export const Zoomed = lineScenario('zoomed')

export const BarHorizontal: StoryObj = {
	render: () => (
		<div class="oracle-box">
			<BarChart
				{...barGuideOptions}
				data={barGuideRows}
				xDataKey="day"
				orientation="horizontal"
				bars={[{ dataKey: 'value', fill: 'var(--chart-line-primary)' }]}
				ariaLabel="Daily progress"
				tooltip
			/>
		</div>
	),
}

export const ComposedInteractive: StoryObj = {
	render: () => (
		<div class="oracle-box">
			<ComposedChart
				{...composedGuideOptions}
				data={composedGuideRows}
				lines={[{ dataKey: 'value', strokeWidth: 2 }]}
				bars={[{ dataKey: 'bar', fill: 'var(--chart-3)' }]}
				maxBarSize={24}
				ariaLabel="Composed release progress"
				xAxis
				tooltip={{ showDatePill: false }}
			/>
		</div>
	),
}
