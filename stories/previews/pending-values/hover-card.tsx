import type { PendingCase } from '../pending-case'

import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from '../../../src/components/hover-card'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'hover-card',
		resolved: true,
		editor: (p) => {
			const open = p.source()
			return (
				<div ref={p.mount}>
					<HoverCard open={open()}>
						<HoverCardTrigger href="#hover-card">HoverCard</HoverCardTrigger>
						<HoverCardContent aria-label="HoverCard body">
							HoverCard opened
						</HoverCardContent>
					</HoverCard>
				</div>
			)
		},
	}),
]
