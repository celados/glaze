import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/token-input.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'token-input',
	field: (s) => s.getByRole('textbox', { name: 'Pick token input' }),
	resolved: (s) =>
		expect(s.getByRole('textbox', { name: 'Pick token input' })).toHaveText(
			'Beta',
		),
	next: (s) =>
		expect(s.getByRole('textbox', { name: 'Pick token input' })).toHaveText(
			'Alpha',
		),
})
