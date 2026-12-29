import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs
// (stories/previews/pending-values/pagination.tsx); the procedure is
// tests/storybook/pending-values.ts.
pendingInput({
	name: 'pagination',
	field: (s) => s.getByRole('navigation', { name: 'Styled pagination' }),
	focus: (s) => s.getByRole('button', { name: '2', exact: true }),
	// The one current page (a locator is strict: a second fails).
	resolved: (s) => expect(s.locator('[aria-current="page"]')).toHaveText('3'),
	next: (s) => expect(s.locator('[aria-current="page"]')).toHaveText('1'),
})
