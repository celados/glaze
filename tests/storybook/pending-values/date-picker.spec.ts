import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/date-picker.tsx);
// the procedure is tests/storybook/pending-values.ts.
const input = (s: import('@playwright/test').Locator) =>
	s.getByRole('textbox', { name: 'Pending date' })

pendingInput({
	name: 'date-picker',
	field: input,
	focus: input,
	resolved: (s) => expect(input(s)).toHaveValue('11/02/2026'),
	next: (s) => expect(input(s)).toHaveValue('11/03/2026'),
})
