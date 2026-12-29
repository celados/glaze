// Shared CandlestickChart oracle fixture data (values verbatim from showcase/lib/docs-data.ts `candlestickChartDocsData`).

export interface CandlestickRow {
	readonly [key: string]: unknown
	date: Date
	open: number
	high: number
	low: number
	close: number
}

export const candlestickRows = (): CandlestickRow[] => [
	{
		date: new Date(Date.UTC(2024, 0, 1)),
		open: 100,
		high: 108,
		low: 96,
		close: 104,
	},
	{
		date: new Date(Date.UTC(2024, 0, 2)),
		open: 104,
		high: 112,
		low: 101,
		close: 109,
	},
	{
		date: new Date(Date.UTC(2024, 0, 3)),
		open: 109,
		high: 115,
		low: 105,
		close: 108,
	},
	{
		date: new Date(Date.UTC(2024, 0, 4)),
		open: 108,
		high: 114,
		low: 102,
		close: 110,
	},
	{
		date: new Date(Date.UTC(2024, 0, 5)),
		open: 110,
		high: 118,
		low: 108,
		close: 115,
	},
	{
		date: new Date(Date.UTC(2024, 0, 6)),
		open: 115,
		high: 120,
		low: 111,
		close: 113,
	},
	{
		date: new Date(Date.UTC(2024, 0, 7)),
		open: 113,
		high: 119,
		low: 110,
		close: 117,
	},
	{
		date: new Date(Date.UTC(2024, 0, 8)),
		open: 117,
		high: 124,
		low: 115,
		close: 121,
	},
	{
		date: new Date(Date.UTC(2024, 0, 9)),
		open: 121,
		high: 126,
		low: 118,
		close: 120,
	},
	{
		date: new Date(Date.UTC(2024, 0, 10)),
		open: 120,
		high: 128,
		low: 117,
		close: 125,
	},
]

export const candlestickRowsUpdated = (): CandlestickRow[] => [
	{
		date: new Date(Date.UTC(2024, 0, 1)),
		open: 105,
		high: 111,
		low: 100,
		close: 102,
	},
	{
		date: new Date(Date.UTC(2024, 0, 2)),
		open: 102,
		high: 109,
		low: 99,
		close: 107,
	},
	{
		date: new Date(Date.UTC(2024, 0, 3)),
		open: 107,
		high: 116,
		low: 104,
		close: 114,
	},
	{
		date: new Date(Date.UTC(2024, 0, 4)),
		open: 114,
		high: 119,
		low: 109,
		close: 111,
	},
	{
		date: new Date(Date.UTC(2024, 0, 5)),
		open: 111,
		high: 115,
		low: 106,
		close: 108,
	},
	{
		date: new Date(Date.UTC(2024, 0, 6)),
		open: 108,
		high: 117,
		low: 107,
		close: 116,
	},
	{
		date: new Date(Date.UTC(2024, 0, 7)),
		open: 116,
		high: 122,
		low: 112,
		close: 120,
	},
	{
		date: new Date(Date.UTC(2024, 0, 8)),
		open: 120,
		high: 125,
		low: 114,
		close: 116,
	},
	{
		date: new Date(Date.UTC(2024, 0, 9)),
		open: 116,
		high: 124,
		low: 115,
		close: 123,
	},
	{
		date: new Date(Date.UTC(2024, 0, 10)),
		open: 123,
		high: 131,
		low: 120,
		close: 129,
	},
]
