import { expect, test } from '@playwright/test'

import { openStory } from './story'

for (const story of ['horizontal', 'composed-from-the-layers']) {
	test(`${story}: the separator resizes, collapses and restores the panel`, async ({
		page,
	}) => {
		await openStory(page, `fluid-resizable--${story}`)
		const handle = page.getByRole('separator', { name: 'Resize files' })
		await expect(handle).toHaveAttribute('aria-orientation', 'vertical')
		await expect(handle).toHaveAttribute('aria-valuenow', '32')
		await handle.press('ArrowRight')
		const expanded = Number(await handle.getAttribute('aria-valuenow'))
		expect(expanded).toBeGreaterThan(32)
		await handle.press('Enter')
		await expect(handle).toHaveAttribute('aria-valuenow', '0')
		await handle.press('Enter')
		await expect(handle).toHaveAttribute('aria-valuenow', String(expanded))
	})
}

test('vertical: dragging moves the horizontal separator', async ({ page }) => {
	await openStory(page, 'fluid-resizable--vertical')
	const handle = page.getByRole('separator', { name: 'Resize editor' })
	await expect(handle).toHaveAttribute('aria-orientation', 'horizontal')
	await expect(handle).toHaveAttribute('aria-valuenow', '60')
	const box = (await handle.boundingBox())!
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
	await page.mouse.down()
	await page.mouse.move(box.x + box.width / 2, box.y - 24, { steps: 4 })
	await page.mouse.up()
	expect(Number(await handle.getAttribute('aria-valuenow'))).toBeLessThan(60)
})

test('disabled: a fixed handle is fainter, keeps the default cursor, ignores drags and leaves the tab order; Lock layout fixes them all', async ({
	page,
}) => {
	await openStory(page, 'fluid-resizable--disabled')
	const pinned = page.getByRole('separator', { name: 'Resize pinned' })
	const inbox = page.getByRole('separator', { name: 'Resize inbox' })
	const look = (handle: typeof pinned) =>
		handle.evaluate((node) => {
			const style = getComputedStyle(node)
			return { line: style.backgroundColor, cursor: style.cursor }
		})
	const fixed = await look(pinned)
	const live = await look(inbox)
	expect(fixed.line).not.toBe(live.line)
	expect(fixed.cursor).toBe('default')
	expect(live.cursor).not.toBe('default')

	const before = await pinned.getAttribute('aria-valuenow')
	const box = (await pinned.boundingBox())!
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
	await page.mouse.down()
	await page.mouse.move(box.x + 80, box.y + box.height / 2, { steps: 4 })
	await page.mouse.up()
	expect(await pinned.getAttribute('aria-valuenow')).toBe(before)
	expect(await pinned.getAttribute('tabindex')).not.toBe('0')

	await page.getByRole('checkbox', { name: 'Lock layout' }).click()
	await expect.poll(() => look(inbox)).toEqual(fixed)
})
