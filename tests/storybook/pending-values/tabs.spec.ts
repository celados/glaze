import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/tabs.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'tabs',
	field: (s) => s.getByRole('tablist'),
	focus: (s) => s.getByRole('tab', { name: 'Beta' }),
	// The one selected tab (a locator is strict: a second fails).
	resolved: (s) =>
		expect(s.getByRole('tab', { selected: true })).toHaveAccessibleName('Beta'),
	next: (s) =>
		expect(s.getByRole('tab', { selected: true })).toHaveAccessibleName(
			'Alpha',
		),
})
