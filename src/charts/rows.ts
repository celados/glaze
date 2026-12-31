// Row comparison shared by the data-update logic. Ported from bklit-tanstack-charts (MIT)
// migrated/charts/kit/use-data-updated.ts at 9bdabac.
import { sameValue } from './guards'

type Rows = readonly Readonly<Record<string, unknown>>[]

export const sameRows = (a: Rows, b: Rows): boolean =>
	a === b ||
	(a.length === b.length &&
		a.every((row, i) => {
			const other = b[i]!
			const keys = Object.keys(row)
			return (
				keys.length === Object.keys(other).length &&
				keys.every((key) => sameValue(row[key], other[key]))
			)
		}))
