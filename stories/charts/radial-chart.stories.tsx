import type { Meta, StoryObj } from 'storybook-solidjs-vite'

import { RadialShell } from '@celados/glaze/charts/radial'
import { RadialChart } from '@celados/glaze/radial-chart'
import { button } from '@celados/glaze/stylex/button'
import { createSignal, Show } from 'solid-js'

import { radialFixtures } from '../../verification/charts/oracle/fixtures/radial'
import { Readout } from '../fluid/input-story'

export default {
	title: 'Charts/Radial chart',
	parameters: { layout: 'padded' },
} satisfies Meta
function demo(name: keyof typeof radialFixtures): StoryObj {
	return {
		render: () => {
			const [replay, setReplay] = createSignal({ epoch: 0 })
			return (
				<div style={{ width: 'min(100%, 800px)' }}>
					<button
						{...button()}
						onClick={() => setReplay((v) => ({ epoch: v.epoch + 1 }))}
					>
						Replay entrance
					</button>
					<Show when={replay()} keyed>
						{(_replay) => <RadialChart {...radialFixtures[name]} />}
					</Show>
				</div>
			)
		},
	}
}
export const Overview = demo('overview')
export const TodayVsYesterday = demo('today-vs-yesterday')
export const TimeAxis = demo('time-axis')
export const Categories = demo('categories')
export const AngularRings = demo('angular-rings')
export const PatternedDots = demo('patterned-dots')
export const WithoutAnimation: StoryObj = {
	render: () => <RadialChart {...radialFixtures.overview} animate={false} />,
}
export const Controlled: StoryObj = {
	render: () => {
		const [index, setIndex] = createSignal<number | null>(12)
		return (
			<RadialShell
				{...radialFixtures.overview}
				hoveredIndex={index()}
				onHoverChange={setIndex}
				overlay={(state) => (
					<span
						style={{
							position: 'absolute',
							bottom: '0',
							left: '0',
							'font-size': '12px',
						}}
					>
						{(() => {
							const index = state.hoveredIndex()
							return index === null
								? 'Hover a time bin'
								: `Selected bin ${index + 1}`
						})()}
					</span>
				)}
			/>
		)
	},
}
export const Empty: StoryObj = {
	render: () => (
		<RadialChart
			{...radialFixtures.categories}
			data={[]}
			maxValue={40_000_000}
			center={{ defaultLabel: 'No population data', value: 0 }}
		/>
	),
}

const liveRows = [
	{ time: 'Alpha', value: 20 },
	{ time: 'Beta', value: 40 },
	{ time: 'Gamma', value: 60 },
	{ time: 'Delta', value: 80 },
]
const updatedRows = liveRows.map((row) => ({ ...row, value: row.value + 10 }))

/** Data and size change in place while a selected bin remains keyboard-operable. */
export const LiveData: StoryObj = {
	render: () => {
		const [updated, setUpdated] = createSignal(false)
		const [index, setIndex] = createSignal<number | null>(1)
		const update = () => setUpdated((value) => !value)
		return (
			<div>
				<button {...button()} onClick={update}>
					Update data and width
				</button>
				<button {...button()} onClick={() => setIndex(0)}>
					Select first bin
				</button>
				<p>Focus the chart and press U to update its values and width.</p>
				<div data-testid="live-radial-chart">
					<RadialChart
						id="live-radial"
						ariaLabel="Live radial values"
						data={updated() ? updatedRows : liveRows}
						series={[{ dataKey: 'value', label: 'Value' }]}
						layers={[
							{ kind: 'bar', props: {} },
							{ kind: 'scrubber', props: {} },
						]}
						center={{ dataKey: 'value', defaultLabel: 'Total value' }}
						maxWidth={updated() ? 640 : 480}
						nowIndex={3}
						hoveredIndex={index()}
						onHoverChange={setIndex}
						onKeyDown={(event) => {
							if (event.key.toLowerCase() === 'u') update()
						}}
					/>
				</div>
				<Readout name="radial-selected">
					{index() === null ? 'none' : index()}
				</Readout>
				<Readout name="radial-data">
					{updated() ? 'updated' : 'initial'}
				</Readout>
			</div>
		)
	},
}
