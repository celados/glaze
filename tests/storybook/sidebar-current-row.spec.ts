import { expect, test, type Locator } from '@playwright/test'

import { collectErrors, openStory } from './story'

// The current page is one row: it carries `aria-current="page"` (the
// pattern's `data-active` styling hook rides on the same `isActive`), and
// picking another row moves it, whether the row is a function-`render` link
// (rows probe) or a sub-row (inset probe).
const current = (row: Locator) => row.getAttribute('aria-current')
const on = 'page'
const off = null

test('the current row follows a pick (render links)', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, 'patterns-blocks-sidebar--probe-rows')
	const library = page.getByRole('link', { name: 'Library' })
	const inbox = page.getByRole('link', { name: 'Inbox' })
	expect(await current(library)).toEqual(on)
	expect(await current(inbox)).toEqual(off)

	await inbox.click()
	await expect(page.getByTestId('page')).toHaveText('inbox')
	expect(await current(inbox)).toEqual(on)
	expect(await current(library)).toEqual(off)
	await expect(page.locator('[aria-current="page"]')).toHaveCount(1)

	// The row lights its glyph on hover (FF: stroke 1.5 → 2).
	const glyph = page.getByRole('link', { name: 'Alerts' }).locator('svg')
	await expect(glyph).toHaveCSS('stroke-width', '1.5px')
	await page.getByRole('link', { name: 'Alerts' }).hover()
	await expect(glyph).toHaveCSS('stroke-width', '2px')
	expect(errors).toEqual([])
})

test('a sub-row pick moves the current row', async ({ page }) => {
	const errors = collectErrors(page)
	await page.setViewportSize({ width: 1280, height: 800 })
	await openStory(
		page,
		'patterns-blocks-sidebar--inset-breakpoint',
		{},
		{
			mobileBreakpoint: '768',
		},
	)
	const library = page.getByRole('button', { name: 'Library' })
	expect(await current(library)).toEqual(on)

	await page.getByRole('button', { name: 'Projects' }).click()
	const design = page.getByRole('link', { name: 'Design system' })
	await design.click()
	await expect(page.getByTestId('page')).toHaveText('Design system')
	expect(await current(design)).toEqual(on)
	expect(await current(library)).toEqual(off)
	await expect(page.locator('[aria-current="page"]')).toHaveCount(1)
	expect(errors).toEqual([])
})
