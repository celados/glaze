import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/color-picker.tsx);
// the procedure is tests/storybook/pending-values.ts.
const field = (s: import('@playwright/test').Locator) =>
	s.getByRole('textbox', { name: 'Hex' })

pendingInput({
	name: 'color-picker',
	field,
	focus: (s) => s.getByRole('slider', { name: 'Hue' }),
	resolved: (s) => expect(field(s)).toHaveValue('#ef4444'),
	next: (s) => expect(field(s)).toHaveValue('#22c55e'),
})
