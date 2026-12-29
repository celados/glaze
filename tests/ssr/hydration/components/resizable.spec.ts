import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('Resizable: server-renders panels and separator; conditional orientation and disabled hydrate', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'resizable')
	expect.soft(html).toContain('Files')
	expect.soft(html).toContain('Editor')
	expect.soft(html).toContain('role="separator"')
	await hydrated(page)
	expect(await claimed(page, 'resizable')).toMatchObject({ connected: true })
	const separator = page
		.getByTestId('resizables')
		.getByRole('separator', { name: 'Resize panels' })
	await expect(separator).toHaveAttribute('aria-orientation', 'vertical')
	await page.getByRole('button', { name: 'Lock vertical split' }).click()
	await expect(separator).toHaveAttribute('aria-orientation', 'horizontal')
	expect(warnings).toEqual([])
})
