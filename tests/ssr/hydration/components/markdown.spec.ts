import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Markdown renders in the browser only (src/primitives/markdown.tsx): the
// server sends the empty, busy root; the client claims it, loads words and
// renders the text into it.
test('Markdown hydrates its empty root and renders in the browser', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const section = await serverSection(request, 'markdown')
	expect(section).toMatch(/<div[^>]*data-markdown="root"[^>]*><\/div>/)
	expect(section).not.toContain('Fixture reply')

	await hydrated(page)
	const nodes = await claimed(page, 'markdown')
	expect(nodes.count).toBe(1)
	expect(nodes.connected).toBe(true)
	const root = page.getByTestId('markdown-fixture')
	await expect(
		root.getByRole('heading', { name: 'Fixture reply' }),
	).toBeVisible()
	await expect(root).not.toHaveAttribute('aria-busy', 'true')
	expect(warnings).toEqual([])
})
