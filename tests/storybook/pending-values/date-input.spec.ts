import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/date-input.tsx);
// the procedure is tests/storybook/pending-values.ts.
const segment = (s: import('@playwright/test').Locator) =>
	s
		.getByRole('group', { name: 'Pending date' })
		.getByRole('spinbutton', { name: 'day' })

pendingInput({
	name: 'date-input',
	field: (s) => s.getByRole('group', { name: 'Pending date' }),
	focus: segment,
	resolved: (s) => expect(segment(s)).toHaveValue('02'),
	next: (s) => expect(segment(s)).toHaveValue('03'),
})
