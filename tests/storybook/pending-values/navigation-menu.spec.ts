import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs
// (stories/previews/pending-values/navigation-menu.tsx); the procedure is
// tests/storybook/pending-values.ts.
pendingInput({
	name: 'navigation-menu',
	field: (s) => s.getByRole('navigation', { name: 'Pending menu' }),
	focus: (s) => s.getByRole('button', { name: 'Alpha' }),
	resolved: (s) =>
		expect(s.getByRole('button', { name: 'Alpha' })).toHaveAttribute(
			'aria-expanded',
			'true',
		),
	next: async (s) => {
		await expect(s.getByRole('button', { name: 'Beta' })).toHaveAttribute(
			'aria-expanded',
			'true',
		)
		await expect(s.getByRole('button', { name: 'Alpha' })).toHaveAttribute(
			'aria-expanded',
			'false',
		)
	},
})
