import type { PendingCase } from '../pending-case'

import { Rating } from '../../../src/components/rating'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'rating',
		resolved: 2 as number | null,
		next: 4 as number | null,
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<Rating aria-label="Stars" value={value()} />
				</div>
			)
		},
	}),
]
