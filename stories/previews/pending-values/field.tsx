import type { PendingCase } from '../pending-case'

import {
	Field,
	FieldControl,
	FieldError,
	FieldLabel,
} from '../../../src/components/field'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx): Field's controlled input is
 * `invalid`, an error the app decides (a server reply).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'field',
		resolved: true,
		next: false,
		editor: (p) => {
			const invalid = p.source()
			return (
				<div ref={p.mount}>
					<Field invalid={invalid()}>
						<FieldLabel>Styled field</FieldLabel>
						<FieldControl />
						<FieldError match>That handle is taken.</FieldError>
					</Field>
				</div>
			)
		},
	}),
]
