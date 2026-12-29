import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/checkbox.tsx);
// the procedure is tests/storybook/pending-values.ts. Each assertion reads
// the whole value: every row of the group.
pendingInput({
	name: 'checkbox',
	field: (s) => s.getByRole('checkbox'),
	focus: (s) => s.getByRole('checkbox'),
	resolved: (s) =>
		expect(s.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true'),
	next: (s) =>
		expect(s.getByRole('checkbox')).toHaveAttribute('aria-checked', 'mixed'),
})

pendingInput({
	name: 'checkbox-group',
	field: (s) => s.getByRole('group', { name: 'Letters' }),
	focus: (s) => s.getByRole('checkbox', { name: 'Alpha' }),
	resolved: async (s) => {
		await expect(s.getByRole('checkbox', { name: 'Alpha' })).toBeChecked()
		await expect(s.getByRole('checkbox', { name: 'Beta' })).not.toBeChecked()
	},
	next: async (s) => {
		await expect(s.getByRole('checkbox', { name: 'Alpha' })).not.toBeChecked()
		await expect(s.getByRole('checkbox', { name: 'Beta' })).toBeChecked()
	},
})
