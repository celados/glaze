import { expect } from '@playwright/test'

import { pendingOverlay } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/alert-dialog.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingOverlay({
	name: 'alert-dialog',
	field: (s) => s.getByRole('button', { name: 'AlertDialog', exact: true }),
	resolved: (_, page) =>
		expect(page.getByText('AlertDialog opened')).toBeVisible(),
})
