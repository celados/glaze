import { expect } from '@playwright/test'

import { pendingOverlay } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/tooltip.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingOverlay({
	name: 'tooltip',
	field: (s) => s.getByRole('button', { name: 'Tooltip', exact: true }),
	resolved: (_, page) => expect(page.getByText('Tooltip opened')).toBeVisible(),
})
