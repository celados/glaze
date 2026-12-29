import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs
// (stories/previews/pending-values/segmented-control.tsx); the procedure is
// tests/storybook/pending-values.ts.
pendingInput({
	name: 'segmented-control',
	field: (s) => s.getByRole('radiogroup', { name: 'Letters' }),
	focus: (s) => s.getByRole('radio', { name: 'Alpha' }),
	resolved: (s) =>
		expect(s.getByRole('radio', { name: 'Alpha' })).toBeChecked(),
	next: (s) => expect(s.getByRole('radio', { name: 'Beta' })).toBeChecked(),
})
