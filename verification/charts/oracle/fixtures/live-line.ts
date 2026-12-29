// Deterministic streaming data and clock for the `live-line-*` oracle cases: same mulberry32 walk as
// showcase/lib/demo-data.ts, anchored at a fixed UTC timestamp so both sides share identical sample times
// and x-axis labels without reading wall-clock `Date.now()`.

export interface OracleLivePoint {
	readonly time: number
	readonly value: number
}

/** Fixed anchor timestamp (2026-06-30T12:00:00.000Z). */
export const LIVE_BASE_MS = Date.UTC(2026, 5, 30, 12, 0, 0)
export const LIVE_INTERVAL_MS = 600
const LIVE_INTERVAL_SEC = LIVE_INTERVAL_MS / 1000
const LIVE_INITIAL_PRICE = 142.5
export const LIVE_WINDOW_SECS = 30
const LIVE_CUTOFF_SECS = 60

function mulberry32(seed: number): () => number {
	let a = seed >>> 0
	return () => {
		a = (a + 0x6d2b79f5) | 0
		let t = Math.imul(a ^ (a >>> 15), 1 | a)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
}

function seedFromKey(key: string): number {
	let h = 2166136261
	for (let i = 0; i < key.length; i += 1) {
		h ^= key.charCodeAt(i)
		h = Math.imul(h, 16777619)
	}
	return h >>> 0
}

function buildWalk(n: number, extraTicks: number): number[] {
	const rng = mulberry32(seedFromKey(`liveline:${n}`))
	let price = LIVE_INITIAL_PRICE
	let momentum = 0
	const values: number[] = []
	for (let i = 0; i < n; i += 1) {
		momentum = momentum * 0.92 + (rng() - 0.48) * 0.012
		price = Math.max(1, price * (1 + momentum))
		values.push(Math.round(price * 100) / 100)
	}
	for (let i = 0; i < extraTicks; i += 1) {
		momentum = (momentum * 0.88 + (rng() - 0.48) * 0.008) * 0.995
		price = Math.max(1, price * (1 + momentum))
		values.push(Math.round(price * 100) / 100)
	}
	return values
}

const DEFAULT_N = 30
const WALK = buildWalk(DEFAULT_N, 40)

/** Initial 30 seeded points ending one interval before `LIVE_BASE_MS`. */
export function liveLineSeed(): OracleLivePoint[] {
	const nowSec = LIVE_BASE_MS / 1000
	return Array.from({ length: DEFAULT_N }, (_, k) => ({
		time: nowSec - (DEFAULT_N - k) * LIVE_INTERVAL_SEC,
		value: WALK[k] ?? LIVE_INITIAL_PRICE,
	}))
}

/** Appends the `tick`-th (1-indexed) deterministic sample and trims points older than the cutoff. */
export function liveLineAdvance(
	prev: readonly OracleLivePoint[],
	tick: number,
): {
	readonly data: OracleLivePoint[]
	readonly value: number
	readonly nowMs: number
} {
	const nowMs = LIVE_BASE_MS + tick * LIVE_INTERVAL_MS
	const nextTime = nowMs / 1000
	const nextValue = WALK[DEFAULT_N + tick - 1] ?? LIVE_INITIAL_PRICE
	const cutoffTime = nextTime - LIVE_CUTOFF_SECS
	return {
		data: [
			...prev.filter((p) => p.time >= cutoffTime),
			{ time: nextTime, value: nextValue },
		],
		value: nextValue,
		nowMs,
	}
}

/** Rising seed for the momentum case, followed by a sharp drop on ticks so momentum transitions `up` -> `down`. */
export function liveLineMomentumSeed(): OracleLivePoint[] {
	const nowSec = LIVE_BASE_MS / 1000
	return Array.from({ length: 30 }, (_, k) => ({
		time: nowSec - (30 - k) * LIVE_INTERVAL_SEC,
		value: Math.round((100 + k * 0.6 + Math.sin(k / 3) * 0.4) * 100) / 100,
	}))
}

const MOMENTUM_TICKS = [118.2, 114.5, 110.8, 107.2, 104.0, 104.0, 104.0, 104.0]

export function liveLineMomentumAdvance(
	prev: readonly OracleLivePoint[],
	tick: number,
): {
	readonly data: OracleLivePoint[]
	readonly value: number
	readonly nowMs: number
} {
	const nowMs = LIVE_BASE_MS + tick * LIVE_INTERVAL_MS
	const nextTime = nowMs / 1000
	const nextValue = MOMENTUM_TICKS[tick - 1] ?? 104.0
	const cutoffTime = nextTime - LIVE_CUTOFF_SECS
	return {
		data: [
			...prev.filter((p) => p.time >= cutoffTime),
			{ time: nextTime, value: nextValue },
		],
		value: nextValue,
		nowMs,
	}
}

export const formatUsd = (v: number): string => `$${v.toFixed(2)}`

/** Shared font environment for both sides: matches Glaze's reset smoothing and pins `--font-mono` so the showcase's Geist Mono does not diff against system monospace. */
export const ORACLE_MONO_FONT =
	"ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace"

export const formatClockTime = (date: Date): string =>
	date.toLocaleTimeString('en-US', {
		hour12: false,
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
	})

/**
 * Installs a deterministic `Date.now()` clock on the oracle page so the reference chart's internal
 * `stampTip` (`Date.now()`) and Glaze's port produce the exact same time window and x-axis labels.
 */
const realDateNow = Date.now.bind(Date)
let clockMs: number | null = null

export function setOracleClock(ms: number): () => void {
	clockMs = ms
	Date.now = () => clockMs ?? realDateNow()
	return () => {
		clockMs = null
		Date.now = realDateNow
	}
}

export function advanceOracleClock(ms: number): void {
	clockMs = ms
}
