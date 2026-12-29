import type { PendingCase } from '../pending-case'

import {
	Drawer,
	DrawerContent,
	DrawerTitle,
	DrawerTrigger,
} from '../../../src/components/drawer'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'drawer',
		resolved: true,
		editor: (p) => {
			const open = p.source()
			return (
				<div ref={p.mount}>
					<Drawer open={open()}>
						<DrawerTrigger
							render={(p) => (
								<button type="button" {...p}>
									Drawer
								</button>
							)}
						/>
						<DrawerContent aria-label="Drawer body">
							<DrawerTitle>Drawer opened</DrawerTitle>
						</DrawerContent>
					</Drawer>
				</div>
			)
		},
	}),
]
