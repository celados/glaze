import { expect } from '@playwright/test'

import { pendingInput } from '../pending-values'

// This component's pending controlled inputs (stories/previews/pending-values/meter.tsx);
// the procedure is tests/storybook/pending-values.ts. The whole value: the
// meter's value and text, the visible value and the fill's width.
const whole =
	(value: number) => async (s: import('@playwright/test').Locator) => {
		const meter = s.getByRole('meter', { name: 'Styled meter' })
		await expect(meter).toHaveAttribute('aria-valuenow', String(value))
		await expect(meter).toHaveAttribute('aria-valuetext', `${value}%`)
		await expect(s.locator('[data-slot="meter-value"]')).toHaveText(`${value}%`)
		await expect(s.locator('[data-slot="meter-indicator"]')).toHaveAttribute(
			'style',
			new RegExp(`width: ${value}%`),
		)
	}

pendingInput({
	name: 'meter',
	field: (s) => s.getByRole('meter'),
	resolved: whole(40),
	next: whole(80),
})
