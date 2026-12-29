import type { PendingCase } from '../pending-case'

import { Switch } from '../../../src/components/switch'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'switch',
		resolved: true,
		next: false,
		editor: (p) => {
			const checked = p.source()
			return (
				<div ref={p.mount}>
					<Switch checked={checked()} label="Styled switch" />
				</div>
			)
		},
	}),
]
