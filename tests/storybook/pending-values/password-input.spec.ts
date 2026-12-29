import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/password-input.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'password-input',
	field: (s) => s.getByLabel('Pending password', { exact: true }),
	// The toggle: unmounting the input while its field has focus throws in UI
	// SDK (vercel-labs/ui#576, backlog).
	focus: (s) => s.getByRole('button', { name: 'Show password' }),
	resolved: (s) =>
		expect(s.getByLabel('Pending password', { exact: true })).toHaveAttribute(
			'type',
			'password',
		),
	next: (s) =>
		expect(s.getByLabel('Pending password', { exact: true })).toHaveAttribute(
			'type',
			'text',
		),
})
