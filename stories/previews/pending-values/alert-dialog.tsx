import type { PendingCase } from '../pending-case'

import {
	AlertDialog,
	AlertDialogContent,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '../../../src/components/alert-dialog'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'alert-dialog',
		resolved: true,
		editor: (p) => {
			const open = p.source()
			return (
				<div ref={p.mount}>
					<AlertDialog open={open()}>
						<AlertDialogTrigger
							render={(p) => (
								<button type="button" {...p}>
									AlertDialog
								</button>
							)}
						/>
						<AlertDialogContent aria-label="AlertDialog body">
							<AlertDialogTitle>AlertDialog opened</AlertDialogTitle>
						</AlertDialogContent>
					</AlertDialog>
				</div>
			)
		},
	}),
]
