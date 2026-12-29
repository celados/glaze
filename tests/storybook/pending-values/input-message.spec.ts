import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/input-message.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'input-message',
	field: (s) => s.getByRole('textbox', { name: 'Pick input message' }),
	resolved: (s) =>
		expect(s.getByRole('textbox', { name: 'Pick input message' })).toHaveValue(
			'Beta',
		),
	next: (s) =>
		expect(s.getByRole('textbox', { name: 'Pick input message' })).toHaveValue(
			'Alpha',
		),
})
