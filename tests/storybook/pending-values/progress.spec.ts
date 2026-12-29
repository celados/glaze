import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/progress.tsx);
// the procedure is tests/storybook/pending-values.ts. The whole value: the
// progressbar's value and text, the visible value and the fill's width.
const whole =
	(value: number) => async (s: import('@playwright/test').Locator) => {
		const bar = s.getByRole('progressbar', { name: 'Styled progress' })
		await expect(bar).toHaveAttribute('aria-valuenow', String(value))
		await expect(bar).toHaveAttribute('aria-valuetext', `${value}%`)
		await expect(s.locator('[data-slot="progress-value"]')).toHaveText(
			`${value}%`,
		)
		await expect(s.locator('[data-slot="progress-indicator"]')).toHaveAttribute(
			'style',
			new RegExp(`width: ${value}%`),
		)
	}

pendingInput({
	name: 'progress',
	field: (s) => s.getByRole('progressbar'),
	resolved: whole(40),
	next: whole(80),
})
