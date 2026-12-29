// Revenue / costs over 30 days: the values of the reference's area docs demo
// (showcase lib/docs-data.ts areaChartDocsData), on fixed dates so both sides
// of the oracle draw the same ticks.
const DAY = 24 * 60 * 60 * 1000
const START = Date.UTC(2026, 10, 1, 12)

const VALUES: readonly (readonly [number, number])[] = [
	[12000, 8500],
	[13500, 9200],
	[11000, 7800],
	[14500, 10100],
	[13800, 9400],
	[15200, 10800],
	[16000, 11200],
	[14800, 10500],
	[15500, 10900],
	[14200, 9800],
	[16800, 11800],
	[17500, 12400],
	[16200, 11500],
	[15800, 11200],
	[17200, 12100],
	[18500, 13200],
	[17800, 12600],
	[16500, 11700],
	[19200, 13800],
	[18800, 13400],
	[17500, 12400],
	[19800, 14200],
	[20500, 14800],
	[19200, 13600],
	[21000, 15200],
	[21800, 15800],
	[20500, 14600],
	[22500, 16200],
	[23200, 16800],
	[24000, 17400],
]

export type AreaRow = {
	date: Date
	revenue: number
	costs: number
}

export const areaRows = (): AreaRow[] =>
	VALUES.map(([revenue, costs], i) => ({
		date: new Date(START + i * DAY),
		revenue,
		costs,
	}))

/** The same rows with every value scaled, for a data-update step. */
export const areaRowsUpdated = (): AreaRow[] =>
	areaRows().map((row, i) => ({
		...row,
		revenue: Math.round(row.revenue * (1 + 0.25 * Math.sin(i / 3))),
		costs: Math.round(row.costs * (1 + 0.2 * Math.cos(i / 4))),
	}))
