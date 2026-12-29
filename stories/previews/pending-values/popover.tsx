import type { PendingCase } from '../pending-case'

import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '../../../src/components/popover'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'popover',
		resolved: true,
		editor: (p) => {
			const open = p.source()
			return (
				<div ref={p.mount}>
					<Popover open={open()}>
						<PopoverTrigger
							render={(p) => (
								<button type="button" {...p}>
									Popover
								</button>
							)}
						/>
						<PopoverContent aria-label="Popover body">
							Popover opened
						</PopoverContent>
					</Popover>
				</div>
			)
		},
	}),
]
