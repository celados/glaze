import type { PendingCase } from '../pending-case'

import { DatePicker } from '../../../src/components/date-picker'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx). It covers Calendar too: the
 * picker's popup renders the same Calendar parts.
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'date-picker',
		resolved: '2026-11-02' as string | null,
		next: '2026-11-03' as string | null,
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<DatePicker
						locale="en-US"
						today="2026-10-16"
						label="Pending date"
						value={value()}
					/>
				</div>
			)
		},
	}),
]
