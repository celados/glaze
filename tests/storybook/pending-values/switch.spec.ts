import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/switch.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'switch',
	field: (s) => s.getByRole('switch'),
	focus: (s) => s.getByRole('switch'),
	resolved: (s) =>
		expect(s.getByRole('switch')).toHaveAttribute('aria-checked', 'true'),
	next: (s) =>
		expect(s.getByRole('switch')).toHaveAttribute('aria-checked', 'false'),
})
