import type { PendingCase } from '../pending-case'

import { InputMessage } from '../../../src/components/input-message'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'input-message',
		resolved: 'Beta',
		next: 'Alpha',
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<InputMessage value={value()} aria-label="Pick input message" />
				</div>
			)
		},
	}),
]
