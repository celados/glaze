import type { PendingCase } from '../pending-case'

import { Tree } from '../../../src/components/tree'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'tree',
		resolved: 'b',
		next: 'a',
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<Tree
						aria-label="Pick tree"
						items={[
							{ value: 'a', label: 'Alpha' },
							{ value: 'b', label: 'Beta' },
						]}
						value={value()}
					/>
				</div>
			)
		},
	}),
]
