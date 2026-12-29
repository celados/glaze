import type { PendingCase } from '../pending-case'

import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
} from '../../../src/components/combobox'
import { pendingCase } from '../pending-case'

const items = [
	{ value: 'a', label: 'Alpha' },
	{ value: 'b', label: 'Beta' },
]

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'combobox',
		resolved: 'b',
		next: 'a',
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<Combobox items={items} value={value()}>
						<ComboboxInput aria-label="Pick combobox" />
						<ComboboxContent />
					</Combobox>
				</div>
			)
		},
	}),
]
