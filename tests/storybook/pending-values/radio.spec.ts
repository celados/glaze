import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/radio.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'radio',
	field: (s) => s.getByRole('radiogroup', { name: 'Letters' }),
	focus: (s) => s.getByRole('radio', { name: 'Alpha' }),
	resolved: async (s) => {
		await expect(s.getByRole('radio', { name: 'Alpha' })).toBeChecked()
		await expect(s.getByRole('radio', { name: 'Beta' })).not.toBeChecked()
	},
	next: async (s) => {
		await expect(s.getByRole('radio', { name: 'Alpha' })).not.toBeChecked()
		await expect(s.getByRole('radio', { name: 'Beta' })).toBeChecked()
	},
})
