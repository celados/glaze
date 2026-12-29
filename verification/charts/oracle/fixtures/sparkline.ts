// Deterministic Sparkline fixtures matching effect-ui/showcase/src/chart-delta-demo.ts (MIT, Poggen/fluid-effect-ui at faa9e205).

export interface SparklineFixtureDatum {
	readonly label: string
	readonly value: number
}

export function makeSparkData(
	seed: number,
	length: number,
	base: number,
	trend: number,
): SparklineFixtureDatum[] {
	return Array.from({ length }, (_, i) => ({
		label: 'Day ' + (i + 1),
		value: Math.round(
			base +
				trend * i +
				Math.sin(i * 0.7 + seed) * base * 0.12 +
				Math.cos(i * 1.9 + seed * 2) * base * 0.06,
		),
	}))
}

export const sparklineRevenue = makeSparkData(1, 24, 4200, 40)
export const sparklineRevenueUpdated = makeSparkData(11, 24, 3400, 65)
export const sparklineVisitors = makeSparkData(2, 24, 1800, -12)
export const sparklineVisitorsUpdated = makeSparkData(12, 24, 2100, 18)
export const sparklineOrders = makeSparkData(3, 18, 120, 2)
export const sparklineOrdersUpdated = makeSparkData(13, 18, 55, 2)
export const sparklineSyncedOrders = makeSparkData(3, 24, 120, 2)
