export type Rect = { left: number; top: number; width: number; height: number }
export function tiltAt(
	point: { x: number; y: number },
	rect: Rect,
	max: number,
) {
	const px = rect.width > 0 ? (point.x - rect.left) / rect.width : 0.5
	const py = rect.height > 0 ? (point.y - rect.top) / rect.height : 0.5
	return {
		rotateX: (0.5 - py) * max,
		rotateY: (px - 0.5) * max,
		glareX: px * 100,
		glareY: py * 100,
	}
}
export function localRect(target: Rect, parent: Rect) {
	return {
		x: target.left - parent.left,
		y: target.top - parent.top,
		width: target.width,
		height: target.height,
	}
}
