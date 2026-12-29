// Ported from Poggen/fluid-effect-ui (MIT) at faa9e205.
interface TrendPoint {
	x: number
	y: number
}

interface LinearRegression {
	slope: number
	intercept: number
}

/** Fitted segment endpoints in data space (regression x units → value). */
interface TrendSegment {
	x1: number
	y1: number
	x2: number
	y2: number
}

/**
 * Ordinary least-squares fit `y = slope * x + intercept`.
 * Non-finite points are skipped. Returns `null` for fewer than two finite
 * points or zero x-variance (vertical / single-x data).
 *
 * Mean-centered so large x values (epoch ms) don't lose precision.
 */
function computeLinearRegression(
	points: TrendPoint[],
): LinearRegression | null {
	let n = 0
	let sumX = 0
	let sumY = 0
	for (const { x, y } of points) {
		if (Number.isFinite(x) && Number.isFinite(y)) {
			n += 1
			sumX += x
			sumY += y
		}
	}
	if (n < 2) {
		return null
	}
	const meanX = sumX / n
	const meanY = sumY / n
	let covXY = 0
	let varX = 0
	for (const { x, y } of points) {
		if (Number.isFinite(x) && Number.isFinite(y)) {
			const dx = x - meanX
			covXY += dx * (y - meanY)
			varX += dx * dx
		}
	}
	if (varX === 0) {
		return null
	}
	const slope = covXY / varX
	return { slope, intercept: meanY - slope * meanX }
}

/** Regression line evaluated at the min / max finite x of `points`. */
export function computeTrendSegment(points: TrendPoint[]): TrendSegment | null {
	const fit = computeLinearRegression(points)
	if (!fit) {
		return null
	}
	let minX = Number.POSITIVE_INFINITY
	let maxX = Number.NEGATIVE_INFINITY
	for (const { x, y } of points) {
		if (Number.isFinite(x) && Number.isFinite(y)) {
			minX = Math.min(minX, x)
			maxX = Math.max(maxX, x)
		}
	}
	return {
		x1: minX,
		y1: fit.slope * minX + fit.intercept,
		x2: maxX,
		y2: fit.slope * maxX + fit.intercept,
	}
}
