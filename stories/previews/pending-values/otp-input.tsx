import type { PendingCase } from '../pending-case'

import { OTPInput } from '../../../src/components/otp-input'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'otp-input',
		resolved: '1234',
		next: '5678',
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<OTPInput maxLength={4} value={value()} aria-label="Pending code" />
				</div>
			)
		},
	}),
]
