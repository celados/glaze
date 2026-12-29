import { expect, test } from '../diagnostics'
import {
	claimed,
	hydrated,
	sampleThroughHydration,
	serverSection,
	watchWarnings,
} from '../hydration'

// Tabs (docs/ui-sdk-migration/components/tabs.md): the server renders the roles,
// the selection and the selected panel, in either order of list and panels;
// the client claims those nodes, and the indicator (no geometry on the server)
// lands on the selected tab at hydration without travelling.
test('Tabs hydrate their server nodes, the list first or the panels first', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'tabs')
	const section = (id: string) => {
		const start = html.indexOf(`data-testid="${id}"`)
		return html.slice(start, html.indexOf('</section>', start))
	}
	for (const id of ['tabs-list-first', 'tabs-panels-first']) {
		const tabs = section(id)
		expect(tabs).toMatch(/role="tablist"[^>]*aria-label=/)
		expect(tabs).toMatch(
			/<button[^>]*role="tab"[^>]*aria-selected="true"[^>]*data-selected[^>]*>(?:(?!<\/button>).)*Beta/,
		)
		expect(tabs).toMatch(/role="tabpanel"[^>]*aria-labelledby="[^"]+-tab-b"/)
		expect(tabs).toMatch(/data-slot="tabs-indicator"/)
		expect(tabs).not.toMatch(/Alpha (panel|screen)|Gamma (panel|screen)/)
	}
	// Panels first with no default: UI SDK resolves "the first enabled tab"
	// from the tabs, which the server has not rendered when it renders the
	// panels: it selects the first tab and renders no panel. The client adds
	// the panel at hydration. UI SDK documents this since 0.1.0-beta.7 (its
	// Tabs page: a layout with the panels first needs `defaultValue` or a
	// controlled `value`; vercel-labs/ui#533).
	const bare = section('tabs-panels-first-no-default')
	expect(bare).toMatch(/role="tab"[^>]*aria-selected="true"[^>]*data-selected/)
	expect(bare).not.toMatch(/role="tabpanel"/)

	// The indicator's box against the selected tab's (offsets and sizes), every
	// frame from page load until 40 frames after it first has a box after
	// hydration (sampleThroughHydration); null while it has no box.
	const sampler = await sampleThroughHydration(page, () => {
		const scope = '[data-testid="tabs-list-first"]'
		const el = document.querySelector(`${scope} [data-slot="tabs-indicator"]`)
		const tab = document.querySelector(
			`${scope} [data-slot="tabs-tab"][data-selected]`,
		)
		if (!el || !tab) return null
		const a = el.getBoundingClientRect()
		const b = tab.getBoundingClientRect()
		return a.width > 0
			? {
					dx: a.x - b.x,
					width: a.width,
					height: a.height,
					tabWidth: b.width,
				}
			: null
	})
	await hydrated(page)
	const nodes = await claimed(page, 'tabs')
	expect(nodes.count).toBeGreaterThan(10)
	expect(nodes.connected).toBe(true)
	await expect(page.getByText('Alpha bare screen')).toBeVisible()
	// Every frame the indicator has a box, it is the selected tab's: same
	// start, same width, and the height it settles at (no slide, no growth).
	const frames = await sampler.samples()
	expect(frames.some(({ hydrated }) => hydrated)).toBe(true)
	const settled = frames.at(-1)!.value
	for (const { value } of frames) {
		expect(Math.abs(value.dx)).toBeLessThanOrEqual(0.5)
		expect(Math.abs(value.width - value.tabWidth)).toBeLessThanOrEqual(0.5)
		expect(Math.abs(value.height - settled.height)).toBeLessThanOrEqual(0.5)
	}
	// Live after hydration.
	const list = page.getByRole('tablist', { name: 'List first' })
	await list.getByRole('tab', { name: 'Gamma tab' }).click()
	await expect(page.getByText('Gamma panel')).toBeVisible()
	expect(warnings).toEqual([])
})
