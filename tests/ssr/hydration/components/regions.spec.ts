import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

// `region()` through server render and hydration (docs/color-regions.md): a
// tint and a solid region, each with a Select open inside. The server HTML has
// both regions and their open lists; held (before hydration) the page already
// paints the regions' grounds and the lists as on the page, and hydrating
// claims every node and changes no paint.

/** The painted ground and ink of each region and its open list. */
const paints = (page: import('@playwright/test').Page) =>
	page.evaluate(() =>
		['tint', 'solid'].map((ground) => {
			const section = document.querySelector(
				`[data-testid="region-${ground}"]`,
			)!
			const list = section.querySelector('[role="listbox"]')!
			const body = getComputedStyle(document.body)
			const paint = (el: Element) => {
				const style = getComputedStyle(el)
				return `${style.backgroundColor} ${style.color}`
			}
			return {
				ground,
				region: paint(section),
				list: paint(list),
				page: `${body.backgroundColor} ${body.color}`,
			}
		}),
	)

test('regions: server HTML with both grounds and open lists, painted before and after hydration', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const section = await serverSection(request, 'regions')
	for (const ground of ['tint', 'solid'])
		expect(section).toContain(`data-testid="region-${ground}"`)
	expect(section.match(/role="listbox"/g)?.length).toBe(2)

	await held(page)
	const before = await paints(page)
	// Each region paints its own ground (not transparent, not the other's).
	expect(new Set(before.map((p) => p.region)).size).toBe(2)
	for (const p of before)
		expect(p.region.startsWith('rgba(0, 0, 0, 0)'), p.ground).toBe(false)
	// The two lists paint alike: both on the page, whatever ground they open on.
	expect(before[0]!.list).toBe(before[1]!.list)
	await hydrateNow(page)
	await page.waitForFunction(() => 'hydrationFixture' in window)
	expect(await paints(page)).toEqual(before)

	await hydrated(page)
	const nodes = await claimed(page, 'regions')
	expect(nodes.count).toBeGreaterThanOrEqual(6)
	expect(nodes.connected).toBe(true)
	expect(warnings).toEqual([])
})
