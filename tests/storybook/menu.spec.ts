import { expect, test } from '@playwright/test'

import { waitGone, waitSettled } from './popup-frames'
import { collectErrors, openStory } from './story'

// The Menu on UI SDK (docs/ui-sdk-migration/components/menu.md): what a user
// and assistive technology observe. Keyboard scenarios as data are in
// tests/conformance/menu.contract.ts.

const content = '[data-slot="menu-content"]'

test('a dropdown: keyboard open, rows with shortcut hints, a disabled row marked, onAction and focus back', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-menu--basic')
	const trigger = page.getByRole('button', { name: 'Actions' })
	await expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
	await trigger.focus()
	await page.keyboard.press('Enter')
	const menu = page.getByRole('menu')
	await expect(menu).toBeVisible()
	const rename = page.getByRole('menuitem', { name: 'Rename' })
	await expect(rename).toBeFocused()
	await expect(rename).toHaveAttribute('aria-keyshortcuts', /R$/)
	// One shortcut, drawn as keycaps: ⌘/Ctrl and R.
	const shortcut = rename.locator('[data-slot="menu-shortcut"]')
	await expect(shortcut).toHaveCount(1)
	await expect(shortcut).toHaveAttribute('aria-hidden', 'true')
	await expect(shortcut.locator('kbd')).toHaveText([/⌘|Ctrl/, /R/])
	await expect(page.getByRole('menuitem', { name: 'Share' })).toHaveAttribute(
		'aria-disabled',
		'true',
	)
	await page.keyboard.press('ArrowDown')
	await expect(page.getByRole('menuitem', { name: 'Duplicate' })).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(menu).toBeHidden()
	await expect(page.locator('[data-readout="picked"]')).toHaveText('duplicate')
	await expect(trigger).toBeFocused()
	expect(errors).toEqual([])
})

test('rows: muted until highlighted, one highlight surface sliding under them, a destructive row in the danger ink', async ({
	page,
}) => {
	await openStory(page, 'fluid-menu--basic')
	await page.getByRole('button', { name: 'Actions' }).click()
	await waitSettled(page, content)
	const label = (name: string) =>
		page
			.getByRole('menuitem', { name })
			.locator('span')
			.filter({ hasText: new RegExp(`^${name}$`) })
			.last()
	const ink = (name: string) =>
		label(name).evaluate((node) => getComputedStyle(node).color)
	await page.getByRole('menuitem', { name: 'Duplicate' }).hover()
	await expect(
		page.getByRole('menuitem', { name: 'Duplicate' }),
	).toHaveAttribute('data-highlighted', '')
	const muted = await ink('Rename')
	await expect.poll(() => ink('Duplicate')).not.toBe(muted)
	// The row draws no fill: the list's one surface sits under it, and slides
	// (the same element) to the next row.
	const duplicate = page.getByRole('menuitem', { name: 'Duplicate' })
	expect(
		await duplicate.evaluate((node) => getComputedStyle(node).backgroundColor),
	).toBe('rgba(0, 0, 0, 0)')
	const surface = page
		.locator(`${content} [data-slot="fluid-hover-highlight"]`)
		.last()
	const over = async (name: string) => {
		if ((await surface.count()) === 0) return false
		const a = (await surface.boundingBox())!
		const b = (await page.getByRole('menuitem', { name }).boundingBox())!
		return Math.abs(a.y - b.y) < 1 && Math.abs(a.height - b.height) < 1
	}
	await expect.poll(() => over('Duplicate')).toBe(true)
	expect(
		await surface.evaluate((node) => getComputedStyle(node).backgroundColor),
	).not.toBe('rgba(0, 0, 0, 0)')
	const first = await surface.elementHandle()
	await page.getByRole('menuitem', { name: 'Rename' }).hover()
	await expect.poll(() => over('Rename')).toBe(true)
	expect(await surface.evaluate((el, prior) => el === prior, first)).toBe(true)
	expect(await ink('Delete')).not.toBe(muted)
	await expect(page.getByRole('menuitem', { name: 'Delete' })).toHaveAttribute(
		'data-destructive',
		'',
	)
})

test('the popup is the Fluid surface: at least 160px and the trigger, the moderate spring', async ({
	page,
}) => {
	await openStory(page, 'fluid-menu--basic')
	await page.getByRole('button', { name: 'Actions' }).click()
	await waitSettled(page, content)
	const style = await page.locator(content).evaluate((node) => {
		const s = getComputedStyle(node)
		return [
			node.getBoundingClientRect().width >= 160,
			s.borderTopLeftRadius,
			s.transitionDuration,
		]
	})
	expect(style).toEqual([true, '12px', '0.2s'])
})

test('Descriptions: a description sits under the label and describes the row without naming it', async ({
	page,
}) => {
	await openStory(page, 'fluid-menu--descriptions')
	await page.getByRole('button', { name: 'Status' }).click()
	const row = page.getByRole('menuitem', { name: 'Do not disturb' })
	await expect(row).toHaveAccessibleName('Do not disturb')
	await expect(row).toHaveAccessibleDescription('Notifications are muted')
})

test('CheckboxAndRadio: checkbox rows toggle in place, radio rows pick one, the menu stays open', async ({
	page,
}) => {
	await openStory(page, 'fluid-menu--checkbox-and-radio')
	await page.getByRole('button', { name: 'View' }).click()
	const toolbar = page.getByRole('menuitemcheckbox', { name: 'Toolbar' })
	await expect(toolbar).toHaveAttribute('aria-checked', 'true')
	// A shortcut hint on checkbox and radio rows: keycaps and aria-keyshortcuts.
	await expect(toolbar).toHaveAttribute('aria-keyshortcuts', /Shift\+T$/)
	await expect(toolbar.locator('[data-slot="menu-shortcut"] kbd')).toHaveCount(
		3,
	)
	const name = page.getByRole('menuitemradio', { name: 'Name' })
	await expect(name).toHaveAttribute('aria-keyshortcuts', /\+1$/)
	await expect(name.locator('[data-slot="menu-shortcut"] kbd')).toHaveCount(2)
	await toolbar.click()
	await expect(toolbar).toHaveAttribute('aria-checked', 'false')
	const date = page.getByRole('menuitemradio', { name: 'Date modified' })
	await date.click()
	await expect(date).toHaveAttribute('aria-checked', 'true')
	await expect(
		page.getByRole('menuitemradio', { name: 'Name' }),
	).toHaveAttribute('aria-checked', 'false')
	await expect(page.getByRole('menu')).toBeVisible()
	await expect(page.locator('[data-readout="picked"]')).toHaveText(
		'toolbar off, sort date',
	)
	await expect(page.getByRole('group', { name: 'Sort by' })).toBeVisible()
})

test('WorkspaceSwitcher: the chosen row ends in a tick on a neutral fill, an action row keeps the value', async ({
	page,
}) => {
	await openStory(page, 'fluid-menu--workspace-switcher')
	await page.getByRole('button', { name: 'Acme Inc' }).click()
	const acme = page.getByRole('menuitemradio', { name: 'Acme Inc' })
	await expect(acme).toHaveAttribute('aria-checked', 'true')
	// The tick is the row's last child: it follows the label, FF's trailing check.
	await expect(acme.locator('[data-slot="menu-item-indicator"]')).toHaveCount(1)
	await expect(
		acme.evaluate((row) => {
			const last = row.lastElementChild
			return last?.getAttribute('data-slot')
		}),
	).resolves.toBe('menu-item-indicator')
	await expect(acme).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
	const fluid = page.getByRole('menuitemradio', { name: 'Fluid Labs' })
	await expect(fluid).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
	await page.getByRole('menuitem', { name: 'New workspace' }).click()
	await expect(page.getByRole('menu')).toBeHidden()
	await expect(page.locator('[data-readout="picked"]')).toHaveText(
		'acme, created 1',
	)
})

test('Submenus: the arrow keys open and close them and keep focus; hover opens and a pick reports', async ({
	page,
}) => {
	await openStory(page, 'fluid-menu--submenus')
	const trigger = page.getByRole('button', { name: 'File' })
	await trigger.focus()
	await page.keyboard.press('Enter')
	await page.keyboard.press('ArrowDown')
	const share = page.getByRole('menuitem', { name: 'Share' })
	await expect(share).toBeFocused()
	await page.keyboard.press('ArrowRight')
	await expect(page.getByRole('menuitem', { name: 'Copy link' })).toBeFocused()
	await expect(share).toHaveAttribute('aria-expanded', 'true')
	await page.keyboard.press('ArrowLeft')
	await expect(share).toBeFocused()
	await page.keyboard.press('Escape')
	await expect(trigger).toBeFocused()

	await trigger.click()
	await share.hover()
	await page.getByRole('menuitem', { name: 'Send to' }).hover()
	await page.getByRole('menuitem', { name: 'Messages' }).click()
	await expect(page.locator('[data-readout="picked"]')).toHaveText('messages')
	await expect(page.getByRole('menu')).toHaveCount(0)
})

test('Links: link rows are anchors with menu semantics and Enter follows them', async ({
	page,
}) => {
	await openStory(page, 'fluid-menu--links')
	await page.getByRole('button', { name: 'Help' }).focus()
	await page.keyboard.press('Enter')
	const docs = page.getByRole('menuitem', { name: 'Documentation' })
	await expect(docs).toHaveAttribute('href', '#docs')
	await expect(docs).toBeFocused()
	await page.keyboard.press('Enter')
	await expect.poll(() => page.evaluate(() => location.hash)).toBe('#docs')
})

test('StaysOpen: closeOnSelect={false} runs the row and keeps the menu open', async ({
	page,
}) => {
	await openStory(page, 'fluid-menu--stays-open')
	await page.getByRole('button', { name: 'Zoom' }).click()
	await page.getByRole('menuitem', { name: 'Zoom in' }).click()
	await page.getByRole('menuitem', { name: 'Zoom in' }).click()
	await expect(page.locator('[data-readout="picked"]')).toHaveText('120%')
	await expect(page.getByRole('menu')).toBeVisible()
})

test('ContextMenu: a right-click opens it at the pointer; Shift+F10 opens it from the keyboard and focus returns', async ({
	page,
}) => {
	await openStory(page, 'fluid-menu--context-menu')
	const area = page.getByLabel('Canvas')
	const box = (await area.boundingBox())!
	await page.mouse.click(box.x + 30, box.y + 40, { button: 'right' })
	const menu = page.getByRole('menu')
	await expect(menu).toBeVisible()
	const menuBox = (await menu.boundingBox())!
	expect(Math.abs(menuBox.x - (box.x + 30))).toBeLessThan(12)
	await page.getByRole('menuitem', { name: 'Reload' }).click()
	await expect(page.locator('[data-readout="picked"]')).toHaveText('reload')

	await area.focus()
	await page.keyboard.press('Shift+F10')
	await expect(menu).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(area).toBeFocused()
})

test('FromData: items render as Glaze rows, checkbox, radio group and submenu included', async ({
	page,
}) => {
	await openStory(page, 'fluid-menu--from-data')
	await page.getByRole('button', { name: 'Data' }).click()
	await expect(page.getByRole('menuitem', { name: 'Open…' })).toBeVisible()
	await expect(
		page.getByRole('menuitemcheckbox', { name: 'Toolbar' }),
	).toHaveAttribute('aria-checked', 'true')
	await expect(
		page.getByRole('menuitemradio', { name: 'Name' }),
	).toHaveAttribute('aria-checked', 'true')
	await page.getByRole('menuitem', { name: 'Share' }).hover()
	await page.getByRole('menuitem', { name: 'Email' }).click()
	await expect(page.locator('[data-readout="picked"]')).toHaveText('Email')
})

test('Controller: one menu for every row reads the payload of the trigger that opened it', async ({
	page,
}) => {
	await openStory(page, 'fluid-menu--controller')
	await page.getByRole('button', { name: 'Budget options' }).click()
	await page.getByRole('menuitem', { name: 'Rename' }).click()
	await expect(page.locator('[data-readout="picked"]')).toHaveText(
		'rename Budget',
	)
})

test('composed from the layers: the same roles, focus, picks and look as the pre-bound menu', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-menu--composed-from-the-layers')
	for (const name of ['Composed', 'Pre-bound']) {
		const trigger = page.getByRole('button', { name, exact: true })
		await trigger.focus()
		await page.keyboard.press('Enter')
		await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused()
		await waitSettled(page, content)
		expect(
			await page
				.locator(content)
				.evaluate((node) => getComputedStyle(node).borderTopLeftRadius),
		).toBe('12px')
		await page.keyboard.press('ArrowDown')
		await page.keyboard.press('Enter')
		await expect(page.locator('[data-readout="picked"]')).toHaveText(
			`${name.toLowerCase()} archive`,
		)
		await expect(trigger).toBeFocused()
		await waitGone(page, content)
	}
	expect(errors).toEqual([])
})

test('Hints: end-aligned hint sits on one line, truncates when tight and hides when narrow', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-menu--hints')
	await page.getByRole('button', { name: 'Workspace' }).click()
	await waitSettled(page, content)

	const plan = page.getByRole('menuitem', { name: 'Plan', exact: true })
	await expect(plan).toBeVisible()
	await expect(plan).toHaveAccessibleDescription('Free')

	// Single line: the hint sits to the right of the label at the same vertical band.
	const planGeom = await plan.evaluate((row) => {
		const spans = [...row.querySelectorAll('span')]
		const label = spans.find(
			(el) => el.childElementCount === 0 && el.textContent === 'Plan',
		)!
		const hint = row.querySelector<HTMLElement>('span[title="Free"]')!
		const l = label.getBoundingClientRect()
		const h = hint.getBoundingClientRect()
		return {
			sameRow: Math.abs(l.top + l.height / 2 - (h.top + h.height / 2)) < 4,
			endAligned: h.left > l.right,
			hintVisible: getComputedStyle(hint).display !== 'none',
		}
	})
	expect(planGeom).toEqual({
		sameRow: true,
		endAligned: true,
		hintVisible: true,
	})

	// Long hint truncates with ellipsis while the label stays full width.
	const region = page.getByRole('menuitem', { name: 'Region', exact: true })
	const regionTrunc = await region.evaluate((row) => {
		const hint = [...row.querySelectorAll('span')].find(
			(el) =>
				el.getAttribute('title') === 'Europe (Frankfurt) — primary cluster',
		)!
		return {
			visible: getComputedStyle(hint).display !== 'none',
			truncated: hint.scrollWidth > hint.clientWidth,
		}
	})
	expect(regionTrunc).toEqual({ visible: true, truncated: true })

	// Narrow popup: a long label takes the row and the hint hides under 3ch.
	await page.keyboard.press('Escape')
	await waitGone(page, content)
	await page.getByRole('button', { name: 'Narrow' }).click()
	await waitSettled(page, content)
	const longRow = page.getByRole('menuitem', {
		name: 'Workspace notification settings',
		exact: true,
	})
	const narrowHintDisplay = await longRow.evaluate((row) => {
		const hint = [...row.querySelectorAll('span')].find(
			(el) => el.getAttribute('title') === 'Daily',
		)!
		return getComputedStyle(hint).display
	})
	expect(narrowHintDisplay).toBe('none')
	expect(errors).toEqual([])
})
