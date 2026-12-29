import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { collectErrors, openStory } from './story'

// Nav links (`stylex/nav-links`, stories/fluid/nav-links-cases.tsx):
// Tabs' underline look on plain `<nav>` + `<a>` page links with `aria-current="page"`.

const story = (name: string) => `fluid-nav-links--${name}`

async function open(page: Page, name: string) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name))
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

test.describe('Nav links (stylex/nav-links)', () => {
	test('renders plain navigation links with the underline bar on aria-current="page"', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const nav = page.getByRole('navigation', { name: 'Pages' })
		const overview = nav.getByRole('link', { name: 'Overview' })
		const pages = nav.getByRole('link', { name: 'Pages' })

		// Navigation, not tabs.
		await expect(nav.getByRole('tablist')).toHaveCount(0)
		await expect(overview).toHaveAttribute('aria-current', 'page')
		await expect(pages).not.toHaveAttribute('aria-current')

		const bar = (locator: typeof overview) =>
			locator.evaluate((node) => {
				const s = getComputedStyle(node, '::before')
				return { content: s.content, height: s.height }
			})
		const color = (locator: typeof overview) =>
			locator.evaluate((node) => getComputedStyle(node).color)

		await expect.poll(async () => (await bar(overview)).content).toBe('""')
		expect((await bar(overview)).height).toBe('2px')
		expect((await bar(pages)).content).toBe('none')
		expect(await color(overview)).not.toBe(await color(pages))

		// Navigating moves the bar to the new current link.
		await pages.click()
		await expect(pages).toHaveAttribute('aria-current', 'page')
		await expect(overview).not.toHaveAttribute('aria-current')
		expect((await bar(pages)).content).toBe('""')
		expect((await bar(overview)).content).toBe('none')
		done()
	})

	test('icons, zero-shift labels and aria-disabled="true" links', async ({
		page,
	}) => {
		const done = await open(page, 'with-icons')
		const nav = page.getByRole('navigation', { name: 'Workspace sections' })
		const billing = nav.getByRole('link', { name: 'Billing' })
		await expect(billing).toHaveAttribute('aria-disabled', 'true')
		expect(
			await billing.evaluate((node) => ({
				opacity: getComputedStyle(node).opacity,
				pointerEvents: getComputedStyle(node).pointerEvents,
			})),
		).toEqual({ opacity: '0.5', pointerEvents: 'none' })
		done()
	})

	test('vertical orientation draws the active bar on the inline-start edge', async ({
		page,
	}) => {
		const done = await open(page, 'vertical')
		const nav = page.getByRole('navigation', { name: 'Sidebar pages' })
		const overview = nav.getByRole('link', { name: 'Overview' })
		expect(
			await overview.evaluate((node) => {
				const s = getComputedStyle(node, '::before')
				return { content: s.content, width: s.width }
			}),
		).toEqual({ content: '""', width: '2px' })
		done()
	})

	test('overflowing horizontal row hides the native scrollbar and applies the horizontal scroll fade', async ({
		page,
	}) => {
		const done = await open(page, 'overflow')
		const nav = page.getByRole('navigation', { name: 'Narrow pages' })
		const metrics = await nav.evaluate((el) => {
			const cs = getComputedStyle(el)
			return {
				overflowX: cs.overflowX,
				scrollbarWidth: cs.scrollbarWidth,
				scrolls: el.scrollWidth > el.clientWidth,
				maskImage: cs.maskImage,
				animationTimeline: cs.animationTimeline,
			}
		})
		expect(metrics.overflowX).toBe('auto')
		expect(metrics.scrollbarWidth).toBe('none')
		expect(metrics.scrolls).toBe(true)
		expect(metrics.maskImage).toContain('linear-gradient')
		expect(metrics.animationTimeline).toContain('scroll(self inline)')
		done()
	})
})
