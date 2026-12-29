import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/rating.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'rating',
	field: (s) => s.getByRole('radiogroup', { name: 'Stars' }),
	focus: (s) => s.getByRole('radio', { name: '2 stars' }),
	resolved: (s) =>
		expect(s.getByRole('radio', { name: '2 stars' })).toBeChecked(),
	next: (s) => expect(s.getByRole('radio', { name: '4 stars' })).toBeChecked(),
})
