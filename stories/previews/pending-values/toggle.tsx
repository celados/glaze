import type { PendingCase } from '../pending-case'

import { Toggle, ToggleGroup } from '../../../src/components/toggle'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'toggle',
		resolved: true,
		next: false,
		editor: (p) => {
			const pressed = p.source()
			return (
				<div ref={p.mount}>
					<Toggle pressed={pressed()} label="Styled toggle" />
				</div>
			)
		},
	}),
	pendingCase({
		name: 'toggle-group',
		resolved: ['a'],
		next: ['b'],
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<ToggleGroup aria-label="Letters" value={value()}>
						<Toggle value="a" label="Alpha" />
						<Toggle value="b" label="Beta" />
					</ToggleGroup>
				</div>
			)
		},
	}),
]
