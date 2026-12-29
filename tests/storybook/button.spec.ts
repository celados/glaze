import { expect, test, type Locator } from '@playwright/test'

import { collectErrors, openStory } from './story'

const measureAlignment = (el: Locator) =>
	el.evaluate((node) => {
		const svg = node.querySelector('svg')
		if (!svg) throw new Error('missing svg')
		const svgRect = svg.getBoundingClientRect()
		// Find the first non-empty text node inside the button/link.
		const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
		let textNode: Text | null = null
		while (walker.nextNode()) {
			const current = walker.currentNode as Text
			if (current.textContent?.trim()) {
				textNode = current
				break
			}
		}
		if (!textNode) throw new Error('missing text node')
		const range = document.createRange()
		range.selectNodeContents(textNode)
		const textRect = range.getBoundingClientRect()
		const style = getComputedStyle(node)
		return {
			display: style.display,
			svgMidY: svgRect.top + svgRect.height / 2,
			textMidY: textRect.top + textRect.height / 2,
			gapX: textRect.left - svgRect.right,
		}
	})

test('glyph and label align horizontally and vertically on both <Button> and bare button()', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-button--slots-and-alignment')

	for (const key of ['bare-link-compact', 'component-link-compact']) {
		const target = page.locator(`[data-key="${key}"]`)
		const m = await measureAlignment(target)
		// Flex parents blockify inline-flex items to flex.
		expect(m.display, key).toMatch(/^(inline-)?flex$/)
		expect(
			Math.abs(m.svgMidY - m.textMidY),
			`${key} vertical center`,
		).toBeLessThanOrEqual(1.5)
		// Compact size.buttonGap is 4px.
		expect(m.gapX, `${key} horizontal gap`).toBeGreaterThanOrEqual(3)
		expect(m.gapX, `${key} horizontal gap`).toBeLessThanOrEqual(6)
	}

	// Link variant with icon underlines on hover.
	const linkWithIcon = page.locator('[data-key="link-with-icon"]')
	const label = linkWithIcon.locator('span')
	await linkWithIcon.hover()
	await expect(label).toHaveCSS('text-decoration-line', 'underline')
	await page.mouse.move(0, 0)

	// Narrow button truncates with ellipsis while keeping vertical overflow visible
	// so trimmed descenders/diacritics are not clipped.
	const truncated = page.locator('[data-key="truncated"] span')
	const truncMetrics = await truncated.evaluate((el) => {
		const cs = getComputedStyle(el)
		return {
			overflowX: cs.overflowX,
			overflowY: cs.overflowY,
			textOverflow: cs.textOverflow,
			overflows: el.scrollWidth > el.clientWidth,
		}
	})
	expect(truncMetrics).toEqual({
		overflowX: 'clip',
		overflowY: 'visible',
		textOverflow: 'ellipsis',
		overflows: true,
	})
	expect(errors).toEqual([])
})

test('composed button from public layers behaves like the pre-bound component', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-button--composed')
	const button = page.getByRole('button', { name: 'Composed (0)' })
	await expect(button).toHaveAttribute('data-slot', 'button')
	await expect(button).toHaveCSS('display', /^(inline-)?flex$/)
	await button.click()
	await expect(page.getByRole('button', { name: 'Composed (1)' })).toBeVisible()
	expect(errors).toEqual([])
})

test('coarse pointer gives idle buttons a 44px ::after hit area and switches to spinner when busy', async ({
	browser,
}) => {
	const context = await browser.newContext({ hasTouch: true })
	const page = await context.newPage()
	const client = await context.newCDPSession(page)
	await client.send('Emulation.setEmulatedMedia', {
		features: [
			{ name: 'pointer', value: 'coarse' },
			{ name: 'hover', value: 'none' },
		],
	})
	const errors = collectErrors(page)
	await openStory(page, 'fluid-button--held-states')

	const idle = page.locator('[data-key="menu-closed"]')
	const idleAfter = await idle.evaluate((el) => {
		const cs = getComputedStyle(el, '::after')
		return {
			content: cs.content,
			animationName: cs.animationName,
			top: parseFloat(cs.top),
			bottom: parseFloat(cs.bottom),
			pointerEvents: cs.pointerEvents,
		}
	})
	expect(idleAfter.content).toBe('""')
	expect(idleAfter.animationName).toBe('none')
	// 36px button expands 4px above and below to reach 44px.
	expect(idleAfter.top).toBeLessThan(0)
	expect(idleAfter.bottom).toBeLessThan(0)
	expect(idleAfter.pointerEvents).toBe('auto')

	const busy = page.locator('[data-key="busy"]')
	const busyAfter = await busy.evaluate((el) => {
		const cs = getComputedStyle(el, '::after')
		return {
			content: cs.content,
			animationName: cs.animationName,
			top: parseFloat(cs.top),
			borderWidth: parseFloat(cs.borderTopWidth),
			pointerEvents: cs.pointerEvents,
		}
	})
	expect(busyAfter.content).toBe('""')
	expect(busyAfter.animationName).not.toBe('none')
	expect(busyAfter.top).toBe(0)
	expect(busyAfter.borderWidth).toBeGreaterThan(0)
	expect(busyAfter.pointerEvents).toBe('none')

	// Tight button strips (ToggleGroup / Toolbar) clamp `::after` inside their
	// own box so coarse touch targets never overlap adjacent buttons.
	for (const story of ['fluid-toggle--default', 'fluid-toolbar--basic']) {
		await openStory(page, story)
		const stripAfter = await page
			.getByRole('button')
			.first()
			.evaluate((el) => {
				const cs = getComputedStyle(el, '::after')
				return {
					top: parseFloat(cs.top),
					right: parseFloat(cs.right),
					bottom: parseFloat(cs.bottom),
					left: parseFloat(cs.left),
				}
			})
		expect(stripAfter, story).toEqual({ top: 0, right: 0, bottom: 0, left: 0 })
	}

	expect(errors).toEqual([])
	await context.close()
})

test('size="large" steps above default to 44px CTA geometry and holds inside a compact region', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-button--sizes')

	const metrics = (key: string) =>
		page.locator(`[data-key="${key}"]`).evaluate((el) => {
			const cs = getComputedStyle(el)
			const svg = el.querySelector('svg')
			return {
				height: Math.round(el.getBoundingClientRect().height),
				width: Math.round(el.getBoundingClientRect().width),
				paddingLeft: parseFloat(cs.paddingLeft),
				paddingRight: parseFloat(cs.paddingRight),
				fontSize: parseFloat(cs.fontSize),
				borderRadius: parseFloat(cs.borderTopLeftRadius),
				iconSize: svg ? Math.round(svg.getBoundingClientRect().width) : null,
			}
		})

	const plain = await metrics('large-plain')
	expect(plain.height).toBe(44)
	expect(plain.paddingLeft).toBe(20)
	expect(plain.paddingRight).toBe(20)
	expect(plain.fontSize).toBe(15)
	expect(plain.borderRadius).toBe(10)

	const leading = await metrics('large-leading')
	expect(leading.height).toBe(44)
	expect(leading.paddingLeft).toBe(16)
	expect(leading.paddingRight).toBe(20)
	expect(leading.iconSize).toBe(18)

	const trailing = await metrics('large-trailing')
	expect(trailing.paddingLeft).toBe(20)
	expect(trailing.paddingRight).toBe(16)

	const iconOnly = await metrics('large-icon-only')
	expect(iconOnly.width).toBe(44)
	expect(iconOnly.height).toBe(44)
	expect(iconOnly.iconSize).toBe(18)

	const link = await metrics('large-link')
	expect(link.fontSize).toBe(15)
	expect(link.paddingLeft).toBe(0)

	const inCompact = await metrics('large-in-compact')
	expect(inCompact.height).toBe(44)
	expect(inCompact.paddingLeft).toBe(20)
	expect(inCompact.fontSize).toBe(15)

	expect(errors).toEqual([])
})

test('wrap allows long labels to wrap cleanly in narrow containers without changing single-line height', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-button--wrapped')

	const box = (await page.locator('[data-case="narrow-240"]').boundingBox())!
	for (const key of [
		'wrap-primary',
		'wrap-icons',
		'wrap-large',
		'wrap-bare-link',
		'wrap-link-variant',
	]) {
		const el = page.locator(`[data-key="${key}"]`)
		const rect = (await el.boundingBox())!
		expect(rect.width, `${key} fits narrow box`).toBeLessThanOrEqual(
			box.width + 0.5,
		)
		const info = await el.evaluate((node) => {
			const cs = getComputedStyle(node)
			return {
				whiteSpace: cs.whiteSpace,
				textAlign: cs.textAlign,
				paddingTop: parseFloat(cs.paddingTop),
				height: node.getBoundingClientRect().height,
			}
		})
		expect(info.whiteSpace, key).toBe('normal')
		expect(info.textAlign, key).toBe('start')
		if (key === 'wrap-link-variant') {
			expect(info.paddingTop, key).toBe(0)
			expect(info.height, key).toBeGreaterThan(24)
		} else if (key === 'wrap-large') {
			expect(info.height, key).toBeGreaterThan(44)
		} else {
			expect(info.height, key).toBeGreaterThan(36)
		}
	}

	const singlePlain = (await page
		.locator('[data-key="single-plain"]')
		.boundingBox())!
	const singleWrap = (await page
		.locator('[data-key="single-wrap"]')
		.boundingBox())!
	expect(Math.round(singleWrap.height)).toBe(Math.round(singlePlain.height))

	expect(errors).toEqual([])
})
