import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/command.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'command',
	field: (s) => s.getByRole('combobox', { name: 'Pick command' }),
	focus: (s) => s.getByRole('combobox', { name: 'Pick command' }),
	resolved: (s) =>
		expect(s.getByRole('option', { name: 'Beta' })).toHaveAttribute(
			'data-highlighted',
		),
	next: (s) =>
		expect(s.getByRole('option', { name: 'Alpha' })).toHaveAttribute(
			'data-highlighted',
		),
})
