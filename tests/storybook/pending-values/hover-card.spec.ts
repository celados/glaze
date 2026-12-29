import { expect } from '@playwright/test'

import { pendingOverlay } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/hover-card.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingOverlay({
	name: 'hover-card',
	field: (s) => s.getByRole('link', { name: 'HoverCard', exact: true }),
	resolved: (_, page) =>
		expect(page.getByText('HoverCard opened')).toBeVisible(),
})
