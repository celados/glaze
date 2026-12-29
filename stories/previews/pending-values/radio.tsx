import type { PendingCase } from '../pending-case'

import { Radio, RadioGroup } from '../../../src/components/radio'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'radio',
		resolved: 'a' as string | null,
		next: 'b' as string | null,
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<RadioGroup aria-label="Letters" value={value()}>
						<Radio index={0} value="a" label="Alpha" />
						<Radio index={1} value="b" label="Beta" />
					</RadioGroup>
				</div>
			)
		},
	}),
]
