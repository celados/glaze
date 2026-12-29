import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/accordion.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'accordion',
	field: (s) => s.getByRole('button', { name: 'Alpha', exact: true }),
	focus: (s) => s.getByRole('button', { name: 'Beta', exact: true }),
	// The whole value: the one expanded trigger and the one panel (each locator
	// is strict: a second fails).
	resolved: async (s) => {
		await expect(
			s.getByRole('button', { expanded: true }),
		).toHaveAccessibleName('Beta')
		await expect(s.getByRole('region')).toHaveAccessibleName('Beta')
	},
	next: async (s) => {
		await expect(
			s.getByRole('button', { expanded: true }),
		).toHaveAccessibleName('Alpha')
		// Beta's panel plays its exit first.
		await expect(s.getByRole('region')).toHaveCount(1)
		await expect(s.getByRole('region')).toHaveAccessibleName('Alpha')
	},
})
