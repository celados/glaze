export function quadraticBezier(
	start: number,
	control: number,
	end: number,
	progress: number,
) {
	const remaining = 1 - progress
	return (
		remaining * remaining * start +
		2 * remaining * progress * control +
		progress * progress * end
	)
}
