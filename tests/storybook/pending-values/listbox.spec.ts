import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/listbox.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'listbox',
	field: (s) => s.getByRole('listbox', { name: 'Pick listbox' }),
	focus: (s) => s.getByRole('option', { name: 'Beta' }),
	resolved: (s) =>
		expect(s.getByRole('option', { selected: true })).toHaveAccessibleName(
			'Beta',
		),
	next: (s) =>
		expect(s.getByRole('option', { selected: true })).toHaveAccessibleName(
			'Alpha',
		),
})
