import type { PendingCase } from '../pending-case'

import { Tabs, TabsList, TabsTab } from '../../../src/components/tabs'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'tabs',
		resolved: 'beta',
		next: 'alpha',
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<Tabs value={value()}>
						<TabsList aria-label="Styled tabs">
							<TabsTab value="alpha" label="Alpha" />
							<TabsTab value="beta" label="Beta" />
						</TabsList>
					</Tabs>
				</div>
			)
		},
	}),
]
