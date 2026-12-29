import type { PendingCase } from '../pending-case'

import { ColorPicker } from '../../../src/components/color-picker'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'color-picker',
		resolved: '#ef4444',
		next: '#22c55e',
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<ColorPicker aria-label="Pending color" value={value()} />
				</div>
			)
		},
	}),
]
