// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/use-data-updated.ts at 9bdabac.
import { createMemo } from 'solid-js'

import { sameRows } from './rows'

type Rows = readonly Readonly<Record<string, unknown>>[]

/** True once `data` differs in content from the first data rendered. Builders use it to tell a later update (bklit snaps everything, guides included) from the entrance (guides fade in);
 * an equal re-created array stays false. Compared once per array identity. */
export function createDataUpdated(data: () => Rows): () => boolean {
	let first: Rows | undefined
	return createMemo<boolean>((updated) => {
		const rows = data()
		first ??= rows
		return updated === true || !sameRows(first, rows)
	})
}
