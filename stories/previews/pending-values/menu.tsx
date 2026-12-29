import type { PendingCase } from '../pending-case'

import {
	Menu,
	MenuContent,
	MenuItem,
	MenuTrigger,
} from '../../../src/components/menu'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'menu',
		resolved: true,
		editor: (p) => {
			const open = p.source()
			return (
				<div ref={p.mount}>
					<Menu open={open()}>
						<MenuTrigger
							render={(p) => (
								<button type="button" {...p}>
									Menu
								</button>
							)}
						/>
						<MenuContent aria-label="Menu body">
							<MenuItem value="opened" label="Menu opened" />
						</MenuContent>
					</Menu>
				</div>
			)
		},
	}),
]
