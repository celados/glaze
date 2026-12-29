import { RadialChart } from '@celados/glaze/radial-chart'

import '@celados/glaze/chart.css'

export default function RadialChartRings() {
	return (
		<RadialChart
			id="storage-rings"
			ariaLabel="Storage used by device"
			orientation="angular"
			xDataKey="device"
			startAngle={-90}
			endAngle={90}
			maxValue={100}
			ringGap={0.18}
			data={data}
			series={series}
			layers={[
				{
					kind: 'axis',
					props: {
						showCircle: false,
						valueTickFormat: 'percent',
						valueTicks: [0, 25, 50, 75, 100],
					},
				},
				{ kind: 'ring-bar', props: { cornerRadius: 3, segmentGap: 3 } },
			]}
			center={{
				value: (100 * used) / capacity,
				unit: 'percent',
				defaultLabel: 'used across devices',
				hoverLabelSuffix: ' used',
				detailValueKey: 'used',
				detailTotalKey: 'capacity',
				detailSuffix: ' GB',
			}}
			legend={{ showValues: false }}
			maxWidth={480}
		/>
	)
}

const keys = ['photos', 'apps', 'documents'] as const
const series = [
	{ dataKey: 'photos', label: 'Photos', color: 'var(--chart-1)' },
	{ dataKey: 'apps', label: 'Apps', color: 'var(--chart-2)' },
	{ dataKey: 'documents', label: 'Documents', color: 'var(--chart-3)' },
]

// GB per device, innermost ring first; each ring is drawn as % of its device.
const devices = [
	{ device: 'Phone', capacity: 256, photos: 118, apps: 54, documents: 9 },
	{ device: 'Laptop', capacity: 1024, photos: 212, apps: 168, documents: 236 },
	{ device: 'Cloud', capacity: 2048, photos: 846, apps: 0, documents: 412 },
]
const data = devices.map((d) => {
	const used = keys.reduce((sum, key) => sum + d[key], 0)
	return {
		...d,
		used,
		...Object.fromEntries(
			keys.map((key) => [key, (100 * d[key]) / d.capacity]),
		),
	}
})
const capacity = devices.reduce((sum, d) => sum + d.capacity, 0)
const used = data.reduce((sum, d) => sum + d.used, 0)
