import { expect } from '@playwright/test'

import { pendingOverlay } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/drawer.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingOverlay({
	name: 'drawer',
	field: (s) => s.getByRole('button', { name: 'Drawer', exact: true }),
	resolved: (_, page) => expect(page.getByText('Drawer opened')).toBeVisible(),
})
