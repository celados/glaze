import { expect } from '@playwright/test'

import { pendingOverlay } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/dialog.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingOverlay({
	name: 'dialog',
	field: (s) => s.getByRole('button', { name: 'Dialog', exact: true }),
	resolved: (_, page) => expect(page.getByText('Dialog opened')).toBeVisible(),
})
