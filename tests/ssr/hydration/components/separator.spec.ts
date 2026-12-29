import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Separator (UI SDK): the server renders the role, the orientation and the
// decorative line; the client claims the server nodes.
test('Separator: the server renders the role and orientation; hydration claims them', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'separator')
	expect
		.soft(html)
		.toMatch(
			/role="separator"[^>]*aria-orientation="vertical"|aria-orientation="vertical"[^>]*role="separator"/,
		)
	expect.soft(html).toMatch(/role="none"/)
	await hydrated(page)
	expect(await claimed(page, 'separator')).toMatchObject({
		count: 2,
		connected: true,
	})
	expect(warnings).toEqual([])
})
