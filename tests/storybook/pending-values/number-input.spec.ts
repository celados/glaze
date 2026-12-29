import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/number-input.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'number-input',
	field: (s) => s.getByRole('textbox', { name: 'Amount' }),
	focus: (s) => s.getByRole('textbox', { name: 'Amount' }),
	resolved: (s) =>
		expect(s.getByRole('textbox', { name: 'Amount' })).toHaveValue('2'),
	next: (s) =>
		expect(s.getByRole('textbox', { name: 'Amount' })).toHaveValue('4'),
})
