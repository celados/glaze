import { expect } from '@playwright/test'

import { pendingInput, pendingOverlay } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/select.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'select',
	field: (s) => s.getByRole('combobox'),
	resolved: (s) => expect(s.getByRole('combobox')).toHaveText('Beta'),
	next: (s) => expect(s.getByRole('combobox')).toHaveText('Alpha'),
})

pendingOverlay({
	name: 'select-open',
	field: (s) => s.getByRole('combobox', { name: 'Select open' }),
	resolved: (_, page) =>
		expect(page.getByRole('option', { name: 'Alpha' })).toBeVisible(),
})
