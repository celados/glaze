import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

test('area chart and the other cartesian shells hydrate their guide paint, pattern defs, range tables and loading label', async ({
	page,
	request,
}) => {
	const html = await serverSection(request, 'area-chart')
	expect(html).toMatch(/<pattern[^>]* id="[^"]+-chart-background"/)
	expect(html).toMatch(/<pattern[^>]* id="[^"]+-refarea-pattern-0"/)
	expect(html).toContain('gc-guide-range-table')
	expect(html).toMatch(/<output[^>]*>.*Loading revenue/s)
	const warnings = watchWarnings(page)
	await held(page)
	const section = page.getByTestId('hydration-area-chart')
	// The guide paint the server rendered (gradients, masks, patterns and their css) is the node the client keeps painting.
	const paint = await section
		.locator('svg:has(> defs linearGradient, > defs mask, > defs pattern)')
		.first()
		.elementHandle()
	expect(paint).not.toBeNull()
	await hydrateNow(page)
	expect(await claimed(page, 'area-chart')).toMatchObject({
		connected: true,
	})
	expect(await paint!.evaluate((node) => node.isConnected)).toBe(true)
	expect(
		await paint!.evaluate(
			(node) => node.querySelector('defs')!.children.length,
		),
	).toBeGreaterThan(0)
	await expect(section.locator('output')).toHaveText(/Loading revenue/)
	expect(warnings).toEqual([])
})
