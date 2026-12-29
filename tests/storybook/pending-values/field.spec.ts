import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/field.tsx);
// the procedure is tests/storybook/pending-values.ts.
pendingInput({
	name: 'field',
	field: (s) => s.getByRole('textbox', { name: 'Styled field' }),
	focus: (s) => s.getByRole('textbox', { name: 'Styled field' }),
	resolved: (s) =>
		expect(s.getByRole('textbox', { name: 'Styled field' })).toHaveAttribute(
			'aria-invalid',
			'true',
		),
	next: (s) =>
		expect(
			s.getByRole('textbox', { name: 'Styled field' }),
		).not.toHaveAttribute('aria-invalid'),
})
