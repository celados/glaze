export interface CylinderGeometryOptions {
	itemSize?: number
	visibleItems?: number
	variant?: 'concave' | 'convex'
	minScale?: number
	arc?: number
}
const THETA_EDGE = (72 * Math.PI) / 180,
	THETA_CLAMP = (95 * Math.PI) / 180
export function cylinderGeometry(
	width: number,
	options: CylinderGeometryOptions,
) {
	const stageWidth = width || 800,
		visibleItems = Math.max(1, Math.floor(options.visibleItems ?? 5)),
		minScale = Math.max(0, Math.min(1, options.minScale ?? 0.55))
	const edgeOffset = (visibleItems + 1) / 2,
		convex = options.variant === 'convex'
	let scaleSum = 0
	for (let i = 0; i < visibleItems; i++) {
		const t = Math.abs(i - (visibleItems - 1) / 2) / edgeOffset
		scaleSum += convex ? 1 - (1 - minScale) * t : minScale + (1 - minScale) * t
	}
	const size = Math.min(
		options.itemSize ?? 200,
		(stageWidth * 0.65) / Math.max(scaleSum, 0.001),
	)
	const k = Math.max(0.2, (minScale - Math.cos(THETA_EDGE)) / (1 - minScale))
	return {
		halfWidth: stageWidth / 2,
		edgeOffset,
		convex,
		minScale,
		size,
		gap: stageWidth / (visibleItems + 1),
		arc: options.arc ?? size * 0.35,
		k,
		alpha: THETA_EDGE / edgeOffset,
		projection:
			((stageWidth / 2) * (Math.cos(THETA_EDGE) + k)) / Math.sin(THETA_EDGE),
	}
}
export function cylinderBall(
	index: number,
	scroll: number,
	count: number,
	geometry: ReturnType<typeof cylinderGeometry>,
) {
	const g = geometry
	let offset = index - scroll
	if (count > 0) offset -= Math.round(offset / count) * count
	const theta = Math.max(-THETA_CLAMP, Math.min(THETA_CLAMP, offset * g.alpha))
	// Equal-size balls put the camera at infinity; use the analytic limit, not Inf/Inf.
	const x = g.convex
		? offset * g.gap
		: Number.isFinite(g.k)
			? (g.projection * Math.sin(theta)) / (Math.cos(theta) + g.k)
			: (g.halfWidth * Math.sin(theta)) / Math.sin(THETA_EDGE)
	const t = Math.min(Math.abs(offset) / g.edgeOffset, THETA_CLAMP / THETA_EDGE)
	const scale = g.convex
		? 1 - (1 - g.minScale) * t
		: g.minScale + (1 - g.minScale) * t
	const valley = g.arc * (0.5 - (x / g.halfWidth) ** 2)
	return {
		x,
		y: g.convex ? -valley : valley,
		scale,
		visibility: Math.abs(x) > g.halfWidth + g.size ? 'hidden' : 'visible',
	}
}
