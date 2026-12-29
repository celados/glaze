import type { PendingCase } from '../pending-case'

import { DateInput } from '../../../src/components/date-input'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'date-input',
		resolved: '2026-11-02' as string | null,
		next: '2026-11-03' as string | null,
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<DateInput locale="en-US" value={value()} aria-label="Pending date" />
				</div>
			)
		},
	}),
]
