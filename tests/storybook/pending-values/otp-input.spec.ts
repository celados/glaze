import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/otp-input.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'otp-input',
	field: (s) => s.getByRole('textbox', { name: 'Pending code' }),
	focus: (s) => s.getByRole('textbox', { name: 'Pending code' }),
	resolved: (s) =>
		expect(s.getByRole('textbox', { name: 'Pending code' })).toHaveValue(
			'1234',
		),
	next: (s) =>
		expect(s.getByRole('textbox', { name: 'Pending code' })).toHaveValue(
			'5678',
		),
})
