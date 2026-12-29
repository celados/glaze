// Shared ScatterChart oracle fixture data (values verbatim from showcase/lib/docs-data.ts `scatterChartDocsData`).

export interface ScatterRow {
	readonly [key: string]: unknown
	readonly date: Date
	readonly sessions: number
	readonly conversions: number
}

export const scatterRows = (): ScatterRow[] =>
	Array.from({ length: 24 }, (_, i) => ({
		date: new Date(Date.UTC(2023, i, 1)),
		sessions: Math.floor(140 + Math.sin(i / 3) * 90 + ((i * 11) % 40)),
		conversions: Math.floor(70 + Math.cos(i / 2.5) * 55 + ((i * 7) % 35)),
	}))

export const scatterRowsUpdated = (): ScatterRow[] =>
	Array.from({ length: 24 }, (_, i) => ({
		date: new Date(Date.UTC(2023, i, 1)),
		sessions: Math.floor(165 + Math.cos(i / 2.8) * 85 + ((i * 13) % 35)),
		conversions: Math.floor(90 + Math.sin(i / 2.2) * 50 + ((i * 9) % 30)),
	}))
