import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { isAllowed } from '../diagnostics/allowlist'
import { collectFindings, type Finding } from '../diagnostics/sweep'
import { collectErrors, openStory } from './story'

// Breadcrumb, style only (`stylex/breadcrumb`, stories/fluid/breadcrumb-cases.tsx):
// the app's nav, list and links with the part functions spread on them; no
// UI SDK part and no component (the crumbs are the app's router links). The
// old Breadcrumb scenarios (inheritance.md) that are the look: the landmark
// and current page, a separator inside every crumb but the last, compact
// sizing, truncation, a menu crumb's chevron (on UI SDK's Menu), right to
// left. Dropped as behavior, the app's: the overflow collapse hook,
// openOnHover, the full name in a Tooltip and FF's gliding hover across
// crumbs (a Fluid group).

const story = (name: string) => `fluid-breadcrumb--${name}`

async function open(page: Page, name: string) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name))
	return () => {
		expect(errors).toEqual([])
		expect(findings.filter((finding) => !isAllowed(finding))).toEqual([])
	}
}

const style = (target: Locator, name: string) =>
	target.evaluate((n, name) => getComputedStyle(n).getPropertyValue(name), name)

test.describe('Breadcrumb', () => {
	test('the trail is a named landmark; the current page is foreground and announced', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const nav = page.getByRole('navigation', { name: 'Breadcrumb' })
		await expect(nav.getByRole('listitem')).toHaveCount(4)
		const current = nav.locator('[aria-current="page"]')
		await expect(current).toHaveText('Settings')
		const link = nav.getByRole('link', { name: 'Glaze' })
		expect(await style(current, 'color')).not.toBe(await style(link, 'color'))
		done()
	})

	test('every crumb but the last ends in its separator, inside the crumb', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const crumbs = page
			.getByRole('navigation', { name: 'Breadcrumb' })
			.locator('li > *')
		await expect(crumbs).toHaveCount(4)
		for (let i = 0; i < 4; i++) {
			const separator = crumbs.nth(i).locator('svg').last()
			expect(await style(separator, 'display')).toBe(i < 3 ? 'flex' : 'none')
		}
		// Flush: the next crumb starts where this one ends.
		const a = (await crumbs.nth(0).boundingBox())!
		const b = (await crumbs.nth(1).boundingBox())!
		expect(Math.abs(a.x + a.width - b.x)).toBeLessThan(1)
		done()
	})

	test('a link lights on hover; the separator can be left out', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const link = page.getByRole('link', { name: 'Projects' })
		const rest = await style(link, 'color')
		await link.hover()
		await expect.poll(() => style(link, 'color')).not.toBe(rest)
		await open(page, 'plain')
		await expect(page.locator('nav li svg')).toHaveCount(2)
		done()
	})

	test('compact pins 24px crumbs; the default is 28px', async ({ page }) => {
		const done = await open(page, 'compact')
		const height = async (name: string) =>
			(await page
				.getByRole('navigation', { name })
				.getByRole('link', { name: 'Glaze' })
				.boundingBox())!.height
		expect(await height('Default trail')).toBe(28)
		expect(await height('Compact trail')).toBe(24)
		done()
	})

	test('a long link stops at 12rem; the current page cuts where the row ends', async ({
		page,
	}) => {
		const done = await open(page, 'truncation')
		const nav = page.getByRole('navigation', { name: 'Long trail' })
		const link = nav.getByRole('link', {
			name: 'Quarterly planning and roadmap reviews',
		})
		expect((await link.boundingBox())!.width).toBeLessThanOrEqual(192)
		const cut = (target: Locator) =>
			target.evaluate((n) => n.scrollWidth > n.clientWidth)
		expect(await cut(link.locator('span'))).toBe(true)
		const current = nav.locator('[aria-current="page"] span')
		expect(await cut(current)).toBe(true)
		const box = (await nav.boundingBox())!
		const last = (await nav.locator('[aria-current="page"]').boundingBox())!
		expect(last.x + last.width).toBeLessThanOrEqual(box.x + box.width + 0.5)
		done()
	})

	test('a menu crumb turns its chevron down while hovered and open; the menu opens', async ({
		page,
	}) => {
		const done = await open(page, 'menus')
		const glaze = page.getByRole('button', { name: 'Glaze' })
		const chevron = glaze.locator('svg').last()
		expect(await style(chevron, 'rotate')).toBe('0deg')
		await glaze.hover()
		await expect.poll(() => style(chevron, 'rotate')).toBe('90deg')
		await glaze.click()
		await expect(page.getByRole('menuitem', { name: 'Sigil' })).toBeVisible()
		await page.mouse.move(0, 0)
		await expect.poll(() => style(chevron, 'rotate')).toBe('90deg')
		await page.keyboard.press('Escape')
		await expect(glaze).toBeFocused()
		const hidden = page.getByRole('button', { name: 'Show 2 hidden steps' })
		await hidden.click()
		await expect(
			page.getByRole('menuitem', { name: 'Workspace' }),
		).toBeVisible()
		done()
	})

	test('right to left: the trail runs from the right and the chevrons mirror', async ({
		page,
	}) => {
		const done = await open(page, 'right-to-left')
		const nav = page.getByRole('navigation', { name: 'Right to left trail' })
		const home = (await nav.getByRole('link', { name: 'Home' }).boundingBox())!
		const glaze = (await nav
			.getByRole('link', { name: 'Glaze' })
			.boundingBox())!
		expect(home.x).toBeGreaterThan(glaze.x)
		expect(
			await style(
				nav.getByRole('link', { name: 'Home' }).locator('svg').last(),
				'scale',
			),
		).toBe('-1 1')
		done()
	})
})
