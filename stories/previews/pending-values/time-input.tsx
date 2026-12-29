import type { PendingCase } from '../pending-case'

import { TimeInput } from '../../../src/components/time-input'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'time-input',
		resolved: '09:30' as string | null,
		next: '10:30' as string | null,
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<TimeInput locale="en-US" value={value()} aria-label="Pending time" />
				</div>
			)
		},
	}),
]
