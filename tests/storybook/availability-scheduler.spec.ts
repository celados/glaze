import { expect, test } from '@playwright/test'

import { openStory } from './story'

test('days toggle, times edit, ranges add and copy to every day', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-availability-scheduler--default')
	const monday = page.getByRole('group', { name: 'Monday', exact: true })
	await monday
		.getByRole('button', { name: 'Add time range to Monday' })
		.filter({ visible: true })
		.click()
	await expect(
		monday.getByRole('combobox', { name: 'Monday start time' }),
	).toHaveCount(2)
	const start = monday
		.getByRole('combobox', { name: 'Monday start time' })
		.first()
	await start.click()
	await page.getByRole('option', { name: '10:00 AM', exact: true }).click()
	await expect(start).toContainText('10:00 AM')
	await monday
		.getByRole('button', { name: 'Copy Monday hours to other days' })
		.filter({ visible: true })
		.click()
	await page.getByRole('button', { name: 'Every day', exact: true }).click()
	await expect(
		page
			.getByRole('group', { name: 'Tuesday', exact: true })
			.getByRole('combobox', { name: 'Tuesday start time' }),
	).toHaveCount(2)
	const toggle = page.getByRole('switch', {
		name: 'Toggle Tuesday availability',
	})
	await toggle.focus()
	await toggle.press('Space')
	await expect(
		page
			.getByRole('group', { name: 'Tuesday', exact: true })
			.getByText('Unavailable'),
	).toBeVisible()
})
