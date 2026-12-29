import {
	ChoroplethChart,
	type ChoroplethChartProps,
} from '@celados/glaze/choropleth-chart'

import '@celados/glaze/chart.css'

export default function ChoroplethChartShaded() {
	return (
		<ChoroplethChart
			data={data}
			center={[10, 5]}
			graticule
			feature={{
				getFeatureColor: (feature) => {
					const v = users[feature.properties?.name ?? ''] ?? 0
					if (v >= 200) return 'var(--chart-scale-05)'
					if (v >= 140) return 'var(--chart-scale-04)'
					if (v >= 80) return 'var(--chart-scale-03)'
					return 'var(--chart-scale-02)'
				},
			}}
			tooltip={{
				getFeatureValue: (feature) => users[feature.properties?.name ?? ''],
				valueLabel: 'Users',
			}}
			ariaLabel="Users by continent"
		/>
	)
}

const users: Record<string, number> = {
	'North America': 260,
	'South America': 80,
	Europe: 165,
	Africa: 60,
	Asia: 240,
	Oceania: 145,
}

// Six continents as rough outlines: enough to show the map, small enough to inline.
// Rings run clockwise, as d3-geo expects of an exterior ring.
const outline = (name: string, ring: [number, number][]) => ({
	type: 'Feature' as const,
	properties: { name },
	geometry: { type: 'Polygon' as const, coordinates: [ring] },
})

const data: ChoroplethChartProps['data'] = {
	type: 'FeatureCollection',
	features: [
		outline('North America', [
			[-168, 66],
			[-140, 70],
			[-95, 72],
			[-60, 60],
			[-55, 50],
			[-75, 35],
			[-80, 25],
			[-97, 18],
			[-85, 10],
			[-105, 20],
			[-117, 32],
			[-125, 48],
			[-150, 58],
			[-168, 66],
		]),
		outline('South America', [
			[-80, 10],
			[-60, 8],
			[-35, -6],
			[-40, -22],
			[-58, -38],
			[-68, -55],
			[-75, -45],
			[-72, -18],
			[-81, -5],
			[-80, 10],
		]),
		outline('Europe', [
			[-10, 36],
			[-10, 44],
			[-5, 48],
			[-8, 58],
			[5, 62],
			[15, 70],
			[30, 70],
			[40, 60],
			[40, 45],
			[28, 41],
			[20, 38],
			[10, 44],
			[3, 42],
			[-5, 36],
			[-10, 36],
		]),
		outline('Africa', [
			[-17, 21],
			[-8, 35],
			[10, 37],
			[32, 31],
			[43, 12],
			[51, 11],
			[40, -15],
			[32, -28],
			[20, -35],
			[12, -17],
			[9, 4],
			[-8, 5],
			[-17, 14],
			[-17, 21],
		]),
		outline('Asia', [
			[40, 45],
			[40, 60],
			[60, 70],
			[100, 77],
			[140, 72],
			[170, 65],
			[160, 58],
			[140, 50],
			[130, 42],
			[122, 30],
			[110, 20],
			[105, 10],
			[100, 2],
			[95, 15],
			[80, 8],
			[72, 20],
			[57, 25],
			[48, 30],
			[36, 36],
			[40, 45],
		]),
		outline('Oceania', [
			[114, -22],
			[130, -12],
			[142, -11],
			[153, -25],
			[150, -37],
			[140, -38],
			[130, -32],
			[115, -34],
			[114, -22],
		]),
	],
}
