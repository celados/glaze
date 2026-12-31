// Ported from bklit-tanstack-charts (MIT) migrated/charts/composed/series-order.ts at 9bdabac.

interface MarkLike {
	readonly id?: string
}

/** Paint order follows `order` (the kit emits areas, then lines, then extras). */
export function orderSeriesMarks<M extends MarkLike>(
	marks: readonly M[],
	order: readonly string[],
): M[] {
	const rank = (mark: M): number => {
		const id = mark.id ?? ''
		const match =
			/^(?:line|area|pattern|bar):(.+?)(?::fill(?::fade(?:-left|-right)?)?|:tail)?$/u.exec(
				id,
			)
		if (
			id.startsWith('grid-') ||
			/:guide:(?:band|weekends|deadline):/u.test(id)
		) {
			return -2
		}
		if (!match || id.endsWith(':dot')) {
			return -1
		}
		const index = order.indexOf(match[1]!)
		return index === -1 ? order.length : index
	}
	const guides = marks.filter((m) => rank(m) === -2)
	const series = marks.filter((m) => rank(m) >= 0)
	const rest = marks.filter((m) => rank(m) === -1)
	// Stable: within one dataKey an area stays beneath its line (kit order).
	series.sort((a, b) => rank(a) - rank(b))
	return [...guides, ...series, ...rest]
}
