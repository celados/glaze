// Fixed heatmap fixtures (deterministic mulberry32 from showcase/lib/demo-data.ts against fixed 2026-06-30 anchor).
export interface HeatmapFixtureBin {
	count: number
	bin: number
	date: Date
}

export interface HeatmapFixtureColumn {
	bin: number
	bins: HeatmapFixtureBin[]
}

function mulberry32(seed: number): () => number {
	let a = seed >>> 0
	return () => {
		a |= 0
		a = (a + 0x6d2b79f5) | 0
		let t = Math.imul(a ^ (a >>> 15), 1 | a)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
}

function seedFromKey(key: string): number {
	let h = 2166136261
	for (let i = 0; i < key.length; i++) {
		h ^= key.charCodeAt(i)
		h = Math.imul(h, 16777619)
	}
	return h >>> 0
}

const HEATMAP_FIXED_TODAY = new Date(2026, 5, 30)
const HEATMAP_WEEKS_ONE_YEAR = 52
const HEATMAP_MS_PER_WEEK = 24 * 60 * 60 * 1000 * 7

function heatmapCalendarRangeStart(today: Date, months: number): Date {
	const monthOffset = months === 6 ? months : months - 1
	const start = new Date(today.getFullYear(), today.getMonth() - monthOffset, 1)
	start.setHours(0, 0, 0, 0)
	return start
}

function heatmapWeekStartSunday(date: Date): Date {
	const sunday = new Date(date)
	sunday.setDate(sunday.getDate() - sunday.getDay())
	sunday.setHours(0, 0, 0, 0)
	return sunday
}

function heatmapWeekCount(startSunday: Date, endDate: Date): number {
	const endSunday = heatmapWeekStartSunday(endDate)
	return (
		Math.floor(
			(endSunday.getTime() - startSunday.getTime()) / HEATMAP_MS_PER_WEEK,
		) + 1
	)
}

function countHeatmapWeekDaysOnOrAfter(
	weekStart: Date,
	threshold: Date,
): number {
	const day = new Date(weekStart)
	day.setHours(0, 0, 0, 0)
	const cutoff = new Date(threshold)
	cutoff.setHours(0, 0, 0, 0)
	let count = 0
	for (let i = 0; i < 7; i++) {
		if (day >= cutoff) count++
		day.setDate(day.getDate() + 1)
	}
	return count
}

function heatmapWeekStartAlignedToRange(
	rangeStart: Date,
	minDaysInFirstWeek = 4,
): Date {
	const startDate = heatmapWeekStartSunday(rangeStart)
	const weekEnd = new Date(startDate)
	weekEnd.setDate(weekEnd.getDate() + 6)
	if (rangeStart >= startDate && rangeStart <= weekEnd) {
		return startDate
	}
	while (
		countHeatmapWeekDaysOnOrAfter(startDate, rangeStart) < minDaysInFirstWeek
	) {
		startDate.setDate(startDate.getDate() + 7)
	}
	return startDate
}

function resolveHeatmapWeekRange(today: Date, weeks: number) {
	const endDate = new Date(today)
	endDate.setHours(0, 0, 0, 0)
	if (weeks === HEATMAP_WEEKS_ONE_YEAR) {
		const rangeStart = heatmapCalendarRangeStart(endDate, 12)
		const startDate = heatmapWeekStartAlignedToRange(rangeStart)
		return {
			startDate,
			weekCount: heatmapWeekCount(startDate, endDate),
			rangeStart,
		}
	}
	const startDate = new Date(endDate)
	startDate.setDate(startDate.getDate() - (weeks - 1) * 7)
	startDate.setDate(startDate.getDate() - startDate.getDay())
	startDate.setHours(0, 0, 0, 0)
	return { startDate, weekCount: weeks, rangeStart: null }
}

export function heatmapData(
	weeks = 52,
	key = 'heatmap',
): HeatmapFixtureColumn[] {
	const rng = mulberry32(seedFromKey(`${key}:${weeks}`))
	const { startDate, weekCount, rangeStart } = resolveHeatmapWeekRange(
		HEATMAP_FIXED_TODAY,
		weeks,
	)
	const today = new Date(HEATMAP_FIXED_TODAY)
	today.setHours(0, 0, 0, 0)
	const columns: HeatmapFixtureColumn[] = []

	for (let week = 0; week < weekCount; week++) {
		const weekBusy = rng()
		let burst = 0.85 + weekBusy * 0.3
		if (weekBusy > 0.78) burst = 1.75
		else if (weekBusy < 0.22) burst = 0.28

		const bins: HeatmapFixtureBin[] = []
		for (let day = 0; day < 7; day++) {
			const date = new Date(startDate)
			date.setDate(date.getDate() + week * 7 + day)
			const isOutOfRange =
				date.getTime() > today.getTime() ||
				(rangeStart !== null && date.getTime() < rangeStart.getTime())

			let count = 0
			if (!isOutOfRange) {
				const isWeekend = day === 0 || day === 6
				const activityRandom = rng()
				const activityChance = Math.min(
					0.9,
					(isWeekend ? 0.18 : 0.48) * burst + activityRandom * 0.12,
				)
				const gate = rng()
				if (gate <= activityChance) {
					const level = rng()
					if (level < 0.45) count = 1
					else if (level < 0.7) count = 2
					else if (level < 0.85) count = 3
					else if (level < 0.93) count = 4
					else if (level < 0.97) count = 5
					else if (level < 0.99) count = 6
					else if (level < 0.997) count = 7
					else count = 8
				}
			}

			bins.push({ count, bin: day, date })
		}

		columns.push({ bin: week, bins })
	}

	return columns
}
