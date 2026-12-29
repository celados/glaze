import type { PendingCase } from '../pending-case'

import {
	SegmentedControl,
	SegmentedControlItem,
} from '../../../src/components/segmented-control'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'segmented-control',
		resolved: 'a' as string | null,
		next: 'b' as string | null,
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<SegmentedControl aria-label="Letters" value={value()}>
						<SegmentedControlItem value="a" label="Alpha" />
						<SegmentedControlItem value="b" label="Beta" />
					</SegmentedControl>
				</div>
			)
		},
	}),
]
