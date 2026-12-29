import type { PendingCase } from '../pending-case'

import {
	Dialog,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from '../../../src/components/dialog'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'dialog',
		resolved: true,
		editor: (p) => {
			const open = p.source()
			return (
				<div ref={p.mount}>
					<Dialog open={open()}>
						<DialogTrigger
							render={(p) => (
								<button type="button" {...p}>
									Dialog
								</button>
							)}
						/>
						<DialogContent aria-label="Dialog body">
							<DialogTitle>Dialog opened</DialogTitle>
						</DialogContent>
					</Dialog>
				</div>
			)
		},
	}),
]
