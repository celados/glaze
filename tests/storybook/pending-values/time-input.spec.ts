import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/time-input.tsx);
// the procedure is tests/storybook/pending-values.ts.
const segment = (s: import('@playwright/test').Locator) =>
	s
		.getByRole('group', { name: 'Pending time' })
		.getByRole('spinbutton', { name: 'hour' })

pendingInput({
	name: 'time-input',
	field: (s) => s.getByRole('group', { name: 'Pending time' }),
	focus: segment,
	resolved: (s) => expect(segment(s)).toHaveValue('09'),
	next: (s) => expect(segment(s)).toHaveValue('10'),
})
