import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Steps (patterns/blocks/steps) with no controls and content written as
// getters: the server renders each panel once, the client claims those nodes,
// and each panel mounts once (a second build is a detached copy whose mount
// side effects run too).
test('Steps: each panel renders and mounts once through hydration', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'steps')
	expect.soft(html.match(/ panel<\/p>/g)).toHaveLength(2)

	await hydrated(page)
	const nodes = await claimed(page, 'steps')
	expect(nodes.count).toBeGreaterThan(0)
	expect(nodes.connected).toBe(true)
	await expect(page.getByText('Account panel')).toBeVisible()
	await expect(page.getByText('Workspace panel')).toBeHidden()
	expect(
		await page.evaluate(
			() =>
				(window as unknown as { stepsPanelMounts?: string[] }).stepsPanelMounts,
		),
	).toEqual(['Account', 'Workspace'])
	expect(warnings).toEqual([])
})
