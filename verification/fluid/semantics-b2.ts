import {
	expect,
	type Locator,
	type Page,
	type Route,
	type TestType,
} from '@playwright/test'
// Semantic acceptance for the Phase 2 shard B2 components (carousel dots, file
// thumbnail, table, sidebar), Solid bindings. Pixels are not checked (docs/fluid-sync.md).; these cases cover roles, names, keyboard,
// focus and cleanup.
import path from 'node:path'

type Url = (search: string) => string

const region = '[data-fluid-case][data-ready]'

export async function open(page: Page, url: string) {
	const errors: string[] = []
	page.on('pageerror', (error) => errors.push(error.message))
	page.on('console', (message) => {
		if (message.type() === 'error') errors.push(message.text())
	})
	await page.goto(url)
	await expect(page.locator(region)).toBeVisible()
	return errors
}
export async function tabTo(page: Page, target: Locator) {
	for (let i = 0; i < 30; i++) {
		await page.keyboard.press('Tab')
		if (await target.evaluate((e) => e === document.activeElement)) return
	}
	throw new Error('Tab did not reach the target')
}
export const layers = (page: Page) => page.locator('[data-fluid-layer]').count()
export const runningAnimations = (page: Page) =>
	page.evaluate(
		() =>
			document.getAnimations().filter((a) => a.playState === 'running').length,
	)

export function defineB2Semantics(test: TestType<any, any>, url: Url) {
	test('Fluid FileThumbnail: image, plain file and blob URL cleanup', async ({
		page,
	}) => {
		const revoked: string[] = []
		await page.exposeFunction('__revoked', (url: string) => revoked.push(url))
		await page.addInitScript(() => {
			const revoke = URL.revokeObjectURL.bind(URL)
			URL.revokeObjectURL = (url: string) => {
				;(window as unknown as { __revoked(u: string): void }).__revoked(url)
				revoke(url)
			}
		})
		const errors = await open(page, url('case=fluid-file-thumbnail&unmount'))
		const images = page.getByRole('img', { name: 'photo.png' })
		await expect(images).toHaveCount(4)
		await expect
			.poll(() =>
				images.evaluateAll((all: HTMLImageElement[]) =>
					all.every((img) => img.complete && img.naturalWidth > 0),
				),
			)
			.toBe(true)
		// Each image is a blob URL; the thumbnail is a square of the requested size.
		expect(
			await images.evaluateAll((all: HTMLImageElement[]) =>
				all.map((img) => [
					img.src.startsWith('blob:'),
					Math.round(img.parentElement!.getBoundingClientRect().width),
					Math.round(img.parentElement!.getBoundingClientRect().height),
				]),
			),
		).toEqual([
			[true, 32, 32],
			[true, 48, 48],
			[true, 64, 64],
			[true, 96, 96],
		])
		// A file with no preview shows the document glyph, named after the file.
		await expect(page.getByRole('img', { name: 'notes.txt' })).toHaveCount(4)
		await expect(page.getByRole('status')).toHaveCount(0)
		// Unmounting revokes every blob URL it created.
		await page.locator('[data-fluid-unmount]').click({ force: true })
		await expect(page.locator('[data-fluid-case]')).toHaveCount(0)
		await expect.poll(() => revoked.length).toBeGreaterThanOrEqual(4)
		expect(errors).toEqual([])
	})

	test('Fluid FileThumbnail: an explicit radius overrides the shape', async ({
		page,
	}) => {
		await open(page, url('case=fluid-file-thumbnail&mode=radius'))
		const roots = page.locator('[data-row="image"] > div')
		await expect(roots).toHaveCount(4)
		expect(
			await roots.evaluateAll((all: HTMLElement[]) =>
				all.map((e) => getComputedStyle(e).borderTopLeftRadius),
			),
		).toEqual(['4px', '4px', '4px', '4px'])
		const pill = await browserRadius(
			page,
			url('case=fluid-file-thumbnail&shape=pill'),
		)
		expect(pill).not.toBe('4px')
	})

	test('Fluid FileThumbnail: a PDF shows a spinner, then its first page; a broken one the glyph', async ({
		page,
	}) => {
		// pdf.js loads its worker from a CDN: serve the installed build instead,
		// held back until the spinner has been seen.
		let release!: () => void
		const gate = new Promise<void>((resolve) => (release = resolve))
		await page.route(
			/cdn\.jsdelivr\.net\/npm\/pdfjs-dist@.*pdf\.worker\.min\.mjs/,
			async (route: Route) => {
				await gate
				await route.fulfill({
					path: path.resolve(
						'node_modules/pdfjs-dist/build/pdf.worker.min.mjs',
					),
					contentType: 'text/javascript',
				})
			},
		)
		const errors = await open(page, url('case=fluid-file-thumbnail&mode=pdf'))
		await expect(
			page.getByRole('status', { name: 'Loading preview' }),
		).toBeVisible()
		release()
		const image = page.getByRole('img', { name: 'brief.pdf' })
		await expect(image).toHaveJSProperty('tagName', 'IMG')
		await expect(image).toHaveAttribute('src', /^data:image\/png/)
		await expect(page.getByRole('status')).toHaveCount(0)
		expect(errors).toEqual([])
	})

	test('Fluid FileThumbnail: a PDF pdf.js cannot open falls back to the glyph', async ({
		page,
	}) => {
		await page.route(
			/cdn\.jsdelivr\.net\/npm\/pdfjs-dist@.*pdf\.worker\.min\.mjs/,
			(route: Route) =>
				route.fulfill({
					path: path.resolve(
						'node_modules/pdfjs-dist/build/pdf.worker.min.mjs',
					),
					contentType: 'text/javascript',
				}),
		)
		await open(page, url('case=fluid-file-thumbnail&mode=bad-pdf'))
		const glyph = page.getByRole('img', { name: 'broken.pdf' })
		await expect(glyph).toBeVisible()
		await expect(glyph.locator('svg')).toHaveCount(1)
		await expect(page.getByRole('status')).toHaveCount(0)
	})

	test('Fluid Table: table semantics, lit row, border fade and header rows', async ({
		page,
	}) => {
		const errors = await open(page, url('case=fluid-table&unmount'))
		const table = page.getByRole('table')
		await expect(table).toBeVisible()
		await expect(page.getByRole('columnheader')).toHaveCount(3)
		await expect(page.getByRole('row')).toHaveCount(6)
		await expect(page.getByRole('cell')).toHaveCount(15)
		const rows = page.locator(`${region} tbody tr`)
		const color = (locator: Locator) =>
			locator.evaluate((e: Element) => getComputedStyle(e).color)
		const border = (locator: Locator) =>
			locator.evaluate((e: Element) => getComputedStyle(e).borderBottomColor)
		const rest = await color(rows.nth(2).locator('td').first())
		const restBorder = await border(rows.nth(1))
		// Nothing is lit at rest and header rows never register.
		await expect(page.locator('[data-fluid-hover-active]')).toHaveCount(0)
		await expect(
			page.locator(`${region} thead tr[data-fluid-hover-index]`),
		).toHaveCount(0)
		await rows.nth(2).hover()
		await expect(rows.nth(2)).toHaveAttribute('data-fluid-hover-active', '')
		await expect(
			page.locator('[data-slot="fluid-hover-highlight"]'),
		).toHaveCount(1)
		// The lit row's text lifts to foreground; its rule and the one above fade out.
		await expect
			.poll(() => color(rows.nth(2).locator('td').first()))
			.not.toBe(rest)
		await expect.poll(() => border(rows.nth(2))).toBe('rgba(0, 0, 0, 0)')
		await expect.poll(() => border(rows.nth(1))).toBe('rgba(0, 0, 0, 0)')
		await expect.poll(() => border(rows.nth(3))).toBe(restBorder)
		// A header row has no lit state: pointing at it lights nothing (no row is
		// under the pointer, and the nearest body row is not taken for it).
		await page.locator(`${region} thead tr`).hover()
		await expect(page.locator('[data-fluid-hover-active]')).toHaveCount(0)
		// Header cells are semibold, body cells normal (the variable font's axis).
		expect(
			await page
				.locator(`${region} thead tr`)
				.evaluate((e: Element) => getComputedStyle(e).fontVariationSettings),
		).toContain('550')
		expect(
			await rows
				.first()
				.evaluate((e: Element) => getComputedStyle(e).fontVariationSettings),
		).toContain('400')
		// Leaving drops the highlight and restores the rules.
		await page.mouse.move(0, 0)
		await expect(page.locator('[data-fluid-hover-active]')).toHaveCount(0)
		await expect.poll(() => border(rows.nth(1))).toBe(restBorder)
		// Unmounting releases the highlight, observers and animations.
		await rows.nth(3).hover()
		await page.locator('[data-fluid-unmount]').click({ force: true })
		await expect(page.locator('[data-fluid-case]')).toHaveCount(0)
		await page.waitForTimeout(400)
		expect(await layers(page)).toBe(0)
		expect(await runningAnimations(page)).toBe(0)
		expect(errors).toEqual([])
	})

	test('Fluid Table: the density theme sets the row height, size pins one table', async ({
		page,
	}) => {
		await open(page, url('case=fluid-table'))
		const height = () =>
			page
				.locator(`${region} tbody tr`)
				.first()
				.evaluate((e: Element) => e.getBoundingClientRect().height)
		// FF's cell: 8px padding around the body role's 20px line plus the 1px
		// rule (the rule is part of the row); compact is 5px around an 18px line.
		expect(await height()).toBe(37)
		const compact = await page.goto(url('case=fluid-table&size=compact'))
		expect(compact?.ok()).toBe(true)
		await expect(page.locator(region)).toBeVisible()
		expect(await height()).toBe(29)
		await page.goto(url('case=fluid-table&mode=pin'))
		await expect(page.locator(region)).toBeVisible()
		expect(await height()).toBe(29)
	})

	test('Fluid NavMenu: links, route, roving tab stop and arrow keys', async ({
		page,
	}) => {
		const errors = await open(page, url('case=fluid-nav-menu'))
		const nav = page.getByRole('navigation', { name: 'Primary' })
		await expect(nav.getByRole('link')).toHaveCount(4)
		await expect(nav.getByRole('link', { name: 'Inbox' })).toHaveAttribute(
			'aria-current',
			'page',
		)
		await expect(nav.locator('[aria-current="page"]')).toHaveCount(1)
		const link = (name: string) => nav.getByRole('link', { name })
		await expect(link('Inbox')).toHaveAttribute('tabindex', '0')
		await expect(link('Overview')).toHaveAttribute('tabindex', '-1')
		await tabTo(page, link('Inbox'))
		await expect(page.locator('[data-fluid-ring]')).toHaveCount(1)
		await page.keyboard.press('ArrowDown')
		await expect(link('Projects')).toBeFocused()
		await page.keyboard.press('End')
		await expect(link('Alerts')).toBeFocused()
		await page.keyboard.press('ArrowDown')
		await expect(link('Overview')).toBeFocused()
		await page.keyboard.press('ArrowUp')
		await expect(link('Alerts')).toBeFocused()
		await page.keyboard.press('Home')
		await expect(link('Overview')).toBeFocused()
		// A click moves the route and the tab stop with it, and clears the ring.
		await link('Projects').click()
		await expect(link('Projects')).toHaveAttribute('aria-current', 'page')
		await expect(link('Projects')).toHaveAttribute('tabindex', '0')
		await expect(link('Inbox')).toHaveAttribute('tabindex', '-1')
		await expect(page.locator('[data-fluid-ring]')).toHaveCount(0)
		// One highlight for the hover; the route keeps its own background.
		await link('Alerts').hover()
		await expect(
			page.locator('[data-slot="fluid-hover-highlight"]'),
		).toHaveCount(1)
		await expect(
			page.locator('[data-fluid-selection]:not([data-fluid-exiting])'),
		).toHaveCount(1)
		expect(errors).toEqual([])
	})
}

async function browserRadius(page: Page, target: string) {
	await page.goto(target)
	await expect(page.locator(region)).toBeVisible()
	return page
		.locator('[data-row="image"] > div')
		.first()
		.evaluate((e) => getComputedStyle(e).borderTopLeftRadius)
}
