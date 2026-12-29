import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// FF 070868b: a row's badge and actions center on the row's own button
// height (sm, default, lg; sub sm and md), not on one tuned offset.
const rows = [
	{ key: 'sm', role: 'button', name: 'Row sm', action: 'Add sm' },
	{
		key: 'default',
		role: 'button',
		name: 'Row default',
		action: 'Add default',
	},
	{ key: 'lg', role: 'button', name: 'Row lg', action: 'Add lg' },
	{ key: 'sub-sm', role: 'link', name: 'Sub sm', action: 'Add sub sm' },
	{ key: 'sub-md', role: 'link', name: 'Sub md', action: 'Add sub md' },
] as const

const center = (box: { y: number; height: number } | null) =>
	box ? box.y + box.height / 2 : NaN

test('badges and actions center on every row height', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, 'patterns-blocks-sidebar--probe-row-heights')
	for (const row of rows) {
		const item = page.locator(`[data-key="${row.key}"]`)
		const button = await item
			.getByRole(row.role, { name: row.name, exact: true })
			.boundingBox()
		// The badge and action of this row, not of a nested one.
		const badge = await item.getByTestId('badge').first().boundingBox()
		const action = await item
			.getByRole('button', { name: row.action, exact: true })
			.boundingBox()
		expect(center(badge), `${row.key} badge`).toBeCloseTo(center(button), 0)
		expect(center(action), `${row.key} action`).toBeCloseTo(center(button), 0)
	}
	expect(errors).toEqual([])
})
