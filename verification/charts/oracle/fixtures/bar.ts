// Shared BarChart oracle fixture data (values verbatim from showcase/lib/docs-data.ts `barChartDocsData`).

export interface BarRow {
	readonly [key: string]: unknown
	readonly month: string
	readonly revenue: number
	readonly profit: number
}

export const barRows = (): BarRow[] => [
	{ month: 'Jan', revenue: 12_000, profit: 4500 },
	{ month: 'Feb', revenue: 15_500, profit: 5200 },
	{ month: 'Mar', revenue: 11_000, profit: 3800 },
	{ month: 'Apr', revenue: 18_500, profit: 7100 },
	{ month: 'May', revenue: 16_800, profit: 5400 },
	{ month: 'Jun', revenue: 21_200, profit: 8800 },
]

export const barRowsUpdated = (): BarRow[] => [
	{ month: 'Jan', revenue: 14_800, profit: 6100 },
	{ month: 'Feb', revenue: 12_200, profit: 4100 },
	{ month: 'Mar', revenue: 19_400, profit: 8200 },
	{ month: 'Apr', revenue: 15_100, profit: 5900 },
	{ month: 'May', revenue: 22_600, profit: 9400 },
	{ month: 'Jun', revenue: 17_900, profit: 6800 },
]
