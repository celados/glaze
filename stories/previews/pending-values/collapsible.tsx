import type { PendingCase } from '../pending-case'

import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '../../../src/components/collapsible'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'collapsible',
		resolved: true,
		next: false,
		editor: (p) => {
			const open = p.source()
			return (
				<div ref={p.mount}>
					<Collapsible open={open()}>
						<CollapsibleTrigger label="Styled collapsible" />
						<CollapsiblePanel>Collapsible opened</CollapsiblePanel>
					</Collapsible>
				</div>
			)
		},
	}),
]
