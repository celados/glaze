import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/file-input.tsx);
// the procedure is tests/storybook/pending-values.ts.
const rows = (s: import('@playwright/test').Locator) =>
	s.getByRole('list', { name: 'Pending files' }).getByRole('listitem')

pendingInput({
	name: 'file-input',
	field: (s) => s.getByRole('button', { name: 'Browse pending files' }),
	focus: (s) => s.getByRole('button', { name: 'Browse pending files' }),
	resolved: (s) => expect(rows(s)).toHaveCount(1),
	next: (s) => expect(rows(s)).toHaveCount(2),
})
