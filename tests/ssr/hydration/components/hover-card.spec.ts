import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// The UI SDK HoverCard (docs/ui-sdk-migration/components/hover-card.md):
// the links render on the server, the card rendered open too; the client
// claims the links (the open card's node is replaced: backlog) and opens a
// card on hover.
test('HoverCard hydrates closed and open by default', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const section = await serverSection(request, 'hover-card')
	expect(section).toMatch(
		/<a[^>]*data-slot="hover-card-trigger"[^>]*>Closed card link/,
	)
	expect(section).not.toContain('Closed card preview')
	expect(section).toContain('Open card preview')

	await hydrated(page)
	const nodes = await claimed(page, 'hover-card')
	expect(nodes.count).toBe(2)
	expect(nodes.connected).toBe(true)
	// Not asserted: the card rendered open stays open after hydration. On this
	// shared page it closes (raw UI SDK too; it stays open in a client render,
	// story Fluid/Hover card/Open): docs/ui-sdk-migration/components/hover-card.md, Gaps.
	await page
		.getByRole('link', { name: 'Closed card link' })
		.scrollIntoViewIfNeeded()
	await page.getByRole('link', { name: 'Closed card link' }).hover()
	await expect(page.getByText('Closed card preview')).toBeVisible()
	expect(warnings).toEqual([])
})
