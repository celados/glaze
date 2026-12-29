import type { PendingCase } from '../pending-case'

import {
	Autocomplete,
	AutocompleteContent,
	AutocompleteInput,
} from '../../../src/components/autocomplete'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'autocomplete',
		resolved: 'Beta',
		next: 'Alpha',
		editor: (p) => {
			const value = p.source()
			return (
				<div ref={p.mount}>
					<Autocomplete items={['Alpha', 'Beta']} value={value()}>
						<AutocompleteInput aria-label="Pick autocomplete" />
						<AutocompleteContent />
					</Autocomplete>
				</div>
			)
		},
	}),
]
