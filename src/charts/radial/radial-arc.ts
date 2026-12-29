/* @license Bklit UI radial geometry, MIT. See vendor/bklit-charts-LICENSE. */
/**
 * Dependency-free polar helpers shared by the ring and radial charts.
 * Angles are radians, 0 at 12 o'clock, increasing clockwise (the d3 / visx
 * `arc` convention).
 */

/** Full turn in radians. */
export const TAU = Math.PI * 2

/** Point on a circle where angle 0 is 12 o'clock and angles run clockwise. */
export function polarToCartesian(angle: number, radius: number) {
	return { x: radius * Math.sin(angle), y: -radius * Math.cos(angle) }
}

/** True when the arc `start → end` (radians) covers the whole turn. */
export function isFullArc(startAngle: number, endAngle: number): boolean {
	return Math.abs(endAngle - startAngle) >= TAU - 1e-6
}

/** SVG path of a circle (full arc) or an open arc of radius `r`. */
export function radialArcPath(
	radius: number,
	startAngle: number,
	endAngle: number,
): string {
	if (isFullArc(startAngle, endAngle)) {
		return `M0,${-radius}A${radius},${radius},0,1,1,0,${radius}A${radius},${radius},0,1,1,0,${-radius}Z`
	}
	const a = polarToCartesian(startAngle, radius)
	const b = polarToCartesian(endAngle, radius)
	const large = Math.abs(endAngle - startAngle) > Math.PI ? 1 : 0
	const sweep = endAngle > startAngle ? 1 : 0
	return `M${a.x},${a.y}A${radius},${radius},0,${large},${sweep},${b.x},${b.y}`
}
