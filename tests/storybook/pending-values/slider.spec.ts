import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/slider.tsx);
// the procedure is tests/storybook/pending-values.ts. Every thumb's value is
// asserted, and the count of thumbs through the strict group locator.
pendingInput({
	name: 'slider',
	field: (s) => s.getByRole('slider'),
	focus: (s) => s.getByRole('slider', { name: 'Styled slider' }),
	resolved: async (s) => {
		await expect(s.getByRole('slider')).toHaveCount(1)
		await expect(s.getByRole('slider', { name: 'Styled slider' })).toHaveValue(
			'40',
		)
	},
	next: (s) =>
		expect(s.getByRole('slider', { name: 'Styled slider' })).toHaveValue('70'),
})

pendingInput({
	name: 'slider-range',
	field: (s) => s.getByRole('slider'),
	focus: (s) => s.getByRole('slider', { name: 'Styled range minimum' }),
	resolved: async (s) => {
		await expect(s.getByRole('slider')).toHaveCount(2)
		await expect(
			s.getByRole('slider', { name: 'Styled range minimum' }),
		).toHaveValue('20')
		await expect(
			s.getByRole('slider', { name: 'Styled range maximum' }),
		).toHaveValue('60')
	},
	next: async (s) => {
		await expect(s.getByRole('slider')).toHaveCount(2)
		await expect(
			s.getByRole('slider', { name: 'Styled range minimum' }),
		).toHaveValue('30')
		await expect(
			s.getByRole('slider', { name: 'Styled range maximum' }),
		).toHaveValue('80')
	},
})
