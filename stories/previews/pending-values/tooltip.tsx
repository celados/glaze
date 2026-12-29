import type { PendingCase } from '../pending-case'

import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from '../../../src/components/tooltip'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'tooltip',
		resolved: true,
		editor: (p) => {
			const open = p.source()
			return (
				<div ref={p.mount}>
					<Tooltip open={open()}>
						<TooltipTrigger
							render={(p) => (
								<button type="button" {...p}>
									Tooltip
								</button>
							)}
						/>
						<TooltipContent aria-label="Tooltip body">
							Tooltip opened
						</TooltipContent>
					</Tooltip>
				</div>
			)
		},
	}),
]
