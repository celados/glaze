import type { PendingCase } from '../pending-case'

import {
	TokenInput,
	TokenInputEditor,
	type TokenInputValue,
} from '../../../src/components/token-input'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase<TokenInputValue>({
		name: 'token-input',
		resolved: ['Beta'],
		next: ['Alpha'],
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<TokenInput value={value()}>
						<TokenInputEditor aria-label="Pick token input" />
					</TokenInput>
				</div>
			)
		},
	}),
]
