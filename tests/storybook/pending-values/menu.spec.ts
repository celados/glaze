import { expect } from '@playwright/test'

import { pendingOverlay } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/menu.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingOverlay({
	name: 'menu',
	field: (s) => s.getByRole('button', { name: 'Menu', exact: true }),
	resolved: (_, page) => expect(page.getByText('Menu opened')).toBeVisible(),
})
