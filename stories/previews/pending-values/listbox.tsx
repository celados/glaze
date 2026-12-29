import type { PendingCase } from '../pending-case'

import { Listbox } from '../../../src/components/listbox'
import { pendingCase } from '../pending-case'

const items = [
	{ value: 'a', label: 'Alpha' },
	{ value: 'b', label: 'Beta' },
]

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'listbox',
		resolved: 'b',
		next: 'a',
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<Listbox aria-label="Pick listbox" items={items} value={value()} />
				</div>
			)
		},
	}),
]
