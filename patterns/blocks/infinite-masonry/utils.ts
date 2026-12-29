export type InfiniteMasonryKey = string | number | bigint
/** Same lane threshold and gap equation as beUI infinite-masonry.tsx. */
export function masonryMetrics(
	width: number,
	gap: number,
	maxColumns: number,
	minColumnWidth: number,
) {
	const columns = Math.min(
		Math.max(1, Math.floor(maxColumns)),
		Math.max(1, Math.floor((width + gap) / (minColumnWidth + gap))),
	)
	return {
		columns,
		width,
		columnWidth: Math.max(0, (width - gap * (columns - 1)) / columns),
	}
}
