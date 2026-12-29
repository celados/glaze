export const guideRows = [23, 33, 27, 39, 48, 43, 54, 61].map(
	(value, index) => ({
		date: Date.UTC(2026, 9, 8 + index),
		value,
		low: value - 9,
		high: value + 12,
	}),
)

export const guideOptions = {
	bands: [
		{
			lowerKey: 'low',
			upperKey: 'high',
			fill: 'var(--chart-1)',
			fillOpacity: 0.16,
		},
	],
	weekends: [{ utc: true, fillType: 'pattern' as const }],
	deadlines: [
		{
			date: Date.UTC(2026, 9, 13),
			label: 'Release',
			color: 'oklch(0.64 0.2 25)',
		},
	],
	trendLines: [
		{ dataKey: 'value', strokeStyle: 'gradient' as const, fadeEdges: true },
	],
}

export const barGuideRows = guideRows.map((row, index) => ({
	...row,
	day: String(8 + index),
}))

export const barGuideOptions = {
	weekends: [{ ...guideOptions.weekends[0], dateKey: 'date' }],
	deadlines: [{ ...guideOptions.deadlines[0], dateKey: 'date' }],
	trendLines: guideOptions.trendLines,
}

const day = (date: number) => Date.UTC(2026, 9, date)
const interactionBand = { ...guideOptions.bands[0], label: 'Forecast range' }
const signedRows = guideRows.map((row, index) => ({
	...row,
	low: row.low - 43,
	high: row.high - 31,
	bar: row.value + (index === 4 ? 120 : index % 2 === 0 ? 18 : -7),
}))

export const composedGuideRows = signedRows
export const composedGuideOptions = {
	...guideOptions,
	bands: [interactionBand],
}

export const lineGuideScenarios = {
	'band-interaction': {
		...guideOptions,
		bands: [interactionBand],
		data: guideRows,
	},
	'band-standalone': {
		bands: [interactionBand],
		data: guideRows.map((row, index) =>
			index === 3 ? { ...row, low: null, high: null } : row,
		),
	},
	'band-variants': {
		data: signedRows,
		bands: [
			{
				...interactionBand,
				fillType: 'gradient' as const,
				negativeFill: 'var(--chart-3)',
				fillOpacity: 0.5,
				fadeEdges: { top: true, bottom: true, left: true, right: true },
				upperStroke: { stroke: 'var(--chart-1)', strokeWidth: 2 },
				lowerStroke: false as const,
				curve: 'linear' as const,
			},
			{
				lowerKey: 'value',
				upperKey: 'bar',
				fillType: 'pattern' as const,
				fillOpacity: 0.6,
				fadeEdges: { left: true, right: true },
				curve: 'monotone' as const,
			},
		],
	},
	'deadline-edges': {
		data: guideRows,
		deadlines: [
			{
				date: day(10),
				endDate: day(11),
				label: 'Start',
				fillType: 'solid' as const,
				fade: false,
			},
			{
				date: day(14) + 20 * 3600_000,
				endDate: day(15),
				label: 'Release',
				labelPosition: 'bottom' as const,
				fillType: 'gradient' as const,
			},
		],
	},
	zoomed: {
		...guideOptions,
		data: guideRows.map((row, index) =>
			index === 0
				? { ...row, value: 78 }
				: index === 7
					? { ...row, value: 52, high: 64 }
					: row,
		),
		xDomain: [day(10), day(14)] as [number, number],
	},
}

export type LineGuideScenario = keyof typeof lineGuideScenarios
export function isLineGuideScenario(name: string): name is LineGuideScenario {
	return Object.hasOwn(lineGuideScenarios, name)
}
