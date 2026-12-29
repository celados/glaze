import { expect } from '@playwright/test'

import { pendingOverlay } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/popover.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingOverlay({
	name: 'popover',
	field: (s) => s.getByRole('button', { name: 'Popover', exact: true }),
	resolved: (_, page) => expect(page.getByText('Popover opened')).toBeVisible(),
})
