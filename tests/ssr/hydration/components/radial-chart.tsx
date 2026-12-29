import { createSignal, untrack } from 'solid-js'

import { RadialShell, type RadialLayer } from '../../../../src/charts/radial'
import { RadialChart } from '../../../../src/components/radial-chart'

export const claim = 'svg'
const rows = [
	{ time: 'Alpha', value: 20, comparison: 10 },
	{ time: 'Beta', value: 40, comparison: 20 },
	{ time: 'Gamma', value: 60, comparison: 30 },
	{ time: 'Delta', value: 80, comparison: 40 },
]
const updatedRows = rows.map((row) => ({ ...row, value: row.value + 10 }))
const fewerRows = rows.slice(0, 2)
const series = [{ dataKey: 'value' }, { dataKey: 'comparison' }]
const fewerSeries = series.slice(0, 1)
const layers: readonly RadialLayer[] = [
	{ kind: 'bar', props: {} },
	{ kind: 'line', props: { dataKey: 'value', showNowMarker: true } },
	{ kind: 'scrubber', props: { variant: 'gradient' } },
]
const withAxis: readonly RadialLayer[] = [
	{ kind: 'axis', props: {} },
	...layers,
]

export function Fixture() {
	const [updated, setUpdated] = createSignal(false)
	const [index, setIndex] = createSignal<number | null>(1)
	const [controlled, setControlled] = createSignal(true)
	const [withLayers, setWithLayers] = createSignal(false)
	const [newId, setNewId] = createSignal(false)
	const [rowCount, setRowCount] = createSignal<'all' | 'fewer' | 'empty'>('all')
	const [oneSeries, setOneSeries] = createSignal(false)
	const [legend, setLegend] = createSignal(true)
	return (
		<>
			<section data-testid="radial-hydration-chart">
				<button onClick={() => setIndex(0)}>Reset radial selection</button>
				<button onClick={() => setControlled(false)}>
					Use local selection
				</button>
				<button onClick={() => setWithLayers(true)}>Add axis</button>
				<button onClick={() => setNewId(true)}>Rename radial chart</button>
				<button onClick={() => setRowCount('fewer')}>Shorten data</button>
				<button onClick={() => setRowCount('empty')}>Empty data</button>
				<button onClick={() => setOneSeries(true)}>Drop comparison</button>
				<button onClick={() => setLegend(false)}>Remove legend</button>
				<RadialShell
					id={newId() ? 'renamed-radial' : 'hydration-radial'}
					ariaLabel="Hydrated radial values"
					data={
						rowCount() === 'empty'
							? []
							: rowCount() === 'fewer'
								? fewerRows
								: updated()
									? updatedRows
									: rows
					}
					series={oneSeries() ? fewerSeries : series}
					layers={withLayers() ? withAxis : layers}
					center={{ dataKey: 'value', defaultLabel: 'All bins' }}
					legend={legend() ? {} : undefined}
					animate={false}
					maxWidth={updated() ? 640 : 480}
					hoveredIndex={controlled() ? index() : undefined}
					onHoverChange={setIndex}
					nowIndex={3}
					overlay={(state) => {
						const firstIndex = untrack(state.hoveredIndex)
						return (
							<span data-overlay-initial={String(firstIndex)}>
								{state.hoveredIndex()}
							</span>
						)
					}}
					onKeyDown={(event) => {
						if (event.key.toLowerCase() === 'u') setUpdated((value) => !value)
					}}
				/>
			</section>
			<RadialChart
				id="hydration-radial-public"
				ariaLabel="Public radial chart"
				data={rows}
				series={series}
				layers={layers}
				animate={false}
				maxWidth={updated() ? 640 : 480}
			/>
		</>
	)
}
