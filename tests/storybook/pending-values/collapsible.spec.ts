import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/collapsible.tsx);
// the procedure is tests/storybook/pending-values.ts.
const trigger = (s: import('@playwright/test').Locator) =>
	s.getByRole('button', { name: 'Styled collapsible', exact: true })

pendingInput({
	name: 'collapsible',
	field: trigger,
	focus: trigger,
	resolved: async (s) => {
		await expect(trigger(s)).toHaveAttribute('aria-expanded', 'true')
		await expect(s.getByText('Collapsible opened')).toBeVisible()
	},
	next: async (s) => {
		await expect(trigger(s)).toHaveAttribute('aria-expanded', 'false')
		await expect(s.getByText('Collapsible opened')).toHaveCount(0)
	},
})
