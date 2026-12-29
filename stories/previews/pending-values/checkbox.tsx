import type { PendingCase } from '../pending-case'

import {
	Checkbox,
	CheckboxGroup,
	CheckboxItem,
} from '../../../src/components/checkbox'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'checkbox',
		resolved: true as boolean | 'indeterminate',
		next: 'indeterminate' as boolean | 'indeterminate',
		editor: (p) => {
			const checked = p.source()
			return (
				<div ref={p.mount}>
					<Checkbox checked={checked()} label="Styled checkbox" />
				</div>
			)
		},
	}),
	pendingCase({
		name: 'checkbox-group',
		resolved: ['a'],
		next: ['b'],
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<CheckboxGroup aria-label="Letters" value={value()}>
						<CheckboxItem index={0} value="a" label="Alpha" />
						<CheckboxItem index={1} value="b" label="Beta" />
					</CheckboxGroup>
				</div>
			)
		},
	}),
]
