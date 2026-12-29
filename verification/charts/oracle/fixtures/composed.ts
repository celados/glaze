// Shared ComposedChart oracle fixture data (values verbatim from showcase/lib/docs-data.ts `composedDocsData`).

const DAY_MS = 86_400_000
const START_MS = Date.UTC(2024, 0, 1, 12, 0, 0)
const COUNT = 30

function isoDay(i: number): string {
	return new Date(START_MS + i * DAY_MS).toISOString()
}

function smoothCycle(i: number, phase: number): number {
	const u = i / (COUNT - 1)
	return Math.sin(u * Math.PI * 2 + phase)
}

export interface ComposedRow {
	readonly [key: string]: unknown
	readonly date: string
	readonly units: number
	readonly revenue: number
	readonly runRate: number
}

export const composedRows = (): ComposedRow[] =>
	Array.from({ length: COUNT }, (_, i) => {
		const units = Math.round(
			46 + 14 * smoothCycle(i, 0.35) + 6 * Math.sin(i / 14) + (i / COUNT) * 10,
		)
		const revenue = Math.round(
			96 + 11 * smoothCycle(i, 1.05) + 5 * Math.sin(i / 17) + (i / COUNT) * 18,
		)
		const runRate = Math.round(
			82 + 9 * smoothCycle(i, 1.9) + 5 * Math.cos(i / 16) + (i / COUNT) * 8,
		)
		return {
			date: isoDay(i),
			units: Math.max(18, Math.min(95, units)),
			revenue: Math.max(72, Math.min(155, revenue)),
			runRate: Math.max(62, Math.min(118, runRate)),
		}
	})

export const composedRowsUpdated = (): ComposedRow[] =>
	composedRows().map((row, i) => ({
		date: row.date,
		units: Math.round(row.units * 0.8 + ((i * 7) % 15)),
		revenue: Math.round(row.revenue * 1.15 - ((i * 5) % 12)),
		runRate: Math.round(row.runRate * 0.9 + ((i * 3) % 10)),
	}))
