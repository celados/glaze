import type { PendingCase } from '../pending-case'

import {
	PasswordInput,
	PasswordInputControl,
	PasswordInputToggle,
} from '../../../src/components/password-input'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx): the value and the visibility.
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'password-input',
		resolved: false,
		next: true,
		editor: (p) => {
			const visible = p.source()
			return (
				<div ref={p.mount}>
					<PasswordInput visible={visible()} defaultValue="pending">
						<PasswordInputControl aria-label="Pending password" />
						<PasswordInputToggle />
					</PasswordInput>
				</div>
			)
		},
	}),
]
