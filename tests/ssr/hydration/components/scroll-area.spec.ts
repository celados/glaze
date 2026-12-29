import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	serverSection,
	watchWarnings,
} from '../hydration'

// ScrollArea on UI SDK (docs/ui-sdk-migration/components/scroll-area.md): the
// server renders the parts and the content, which scrolls before hydration
// (the viewport is a native scroller); the client claims the nodes and the
// scrollbar shows on hover.
test('ScrollArea: the server renders a scrolling region; hydrated, the client keeps it and the scrollbar shows on hover', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'scroll-area')
	expect.soft(html).toContain('data-slot="scroll-area-viewport"')
	expect.soft(html).toContain('data-slot="scroll-area-scrollbar"')
	expect.soft(html).toMatch(/Server row (?:<!--\$-->)?30/)

	await held(page)
	const region = page.getByRole('region', { name: 'Server rows' })
	await region.evaluate((element) => element.scrollBy(0, 200))
	expect(await region.evaluate((element) => element.scrollTop)).toBeGreaterThan(
		0,
	)

	await hydrated(page)
	const nodes = await claimed(page, 'scroll-area')
	expect(nodes.count).toBeGreaterThanOrEqual(4)
	expect(nodes.connected).toBe(true)
	await region.scrollIntoViewIfNeeded()
	await region.hover()
	await expect(
		region.locator('xpath=..').locator('[data-slot="scroll-area-scrollbar"]'),
	).toHaveAttribute('data-visible')
	expect(warnings).toEqual([])
})
