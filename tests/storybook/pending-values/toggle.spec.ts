import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/toggle.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'toggle',
	field: (s) => s.getByRole('button', { name: 'Styled toggle' }),
	focus: (s) => s.getByRole('button', { name: 'Styled toggle' }),
	resolved: (s) =>
		expect(s.getByRole('button', { name: 'Styled toggle' })).toHaveAttribute(
			'aria-pressed',
			'true',
		),
	next: (s) =>
		expect(s.getByRole('button', { name: 'Styled toggle' })).toHaveAttribute(
			'aria-pressed',
			'false',
		),
})

pendingInput({
	name: 'toggle-group',
	field: (s) => s.getByRole('group', { name: 'Letters' }),
	focus: (s) => s.getByRole('button', { name: 'Alpha' }),
	resolved: async (s) => {
		await expect(s.getByRole('button', { name: 'Alpha' })).toHaveAttribute(
			'aria-pressed',
			'true',
		)
		await expect(s.getByRole('button', { name: 'Beta' })).toHaveAttribute(
			'aria-pressed',
			'false',
		)
	},
	next: async (s) => {
		await expect(s.getByRole('button', { name: 'Alpha' })).toHaveAttribute(
			'aria-pressed',
			'false',
		)
		await expect(s.getByRole('button', { name: 'Beta' })).toHaveAttribute(
			'aria-pressed',
			'true',
		)
	},
})
