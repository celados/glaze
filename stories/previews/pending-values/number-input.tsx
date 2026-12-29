import type { PendingCase } from '../pending-case'

import {
	NumberInput,
	NumberInputControl,
	NumberInputGroup,
} from '../../../src/components/number-input'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'number-input',
		resolved: 2 as number | null,
		next: 4 as number | null,
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<NumberInput value={value()}>
						<NumberInputGroup>
							<NumberInputControl aria-label="Amount" />
						</NumberInputGroup>
					</NumberInput>
				</div>
			)
		},
	}),
]
