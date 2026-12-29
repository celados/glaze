import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Tree (UI SDK): the server renders the tree, the expanded branch and its
// children; hydrated, a press collapses the branch.
test('Tree: the server renders the expanded branch; hydrated, a press collapses it', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'tree')
	expect.soft(html).toMatch(/role="tree"/)
	expect.soft(html).toMatch(/aria-expanded="true"/)
	expect.soft(html).toContain('index.ts')
	await hydrated(page)
	expect(await claimed(page, 'tree')).toMatchObject({ connected: true })
	const section = page.getByTestId('hydration-tree')
	const branch = section.getByRole('treeitem', { name: 'src' })
	await branch.getByText('src', { exact: true }).click()
	await expect(branch).toHaveAttribute('aria-expanded', 'false')
	expect(warnings).toEqual([])
})
