import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/carousel.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'carousel',
	field: (s) => s.getByRole('region', { name: 'Pick carousel' }),
	resolved: (s) =>
		expect(s.getByRole('tab', { selected: true })).toHaveAccessibleName(
			'Page 2',
		),
	next: (s) =>
		expect(s.getByRole('tab', { selected: true })).toHaveAccessibleName(
			'Page 1',
		),
})
