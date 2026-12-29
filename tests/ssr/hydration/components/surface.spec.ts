import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('SurfaceProvider and SurfaceContent: server-render nested surface levels and hydrate cleanly', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = (await serverSection(request, 'surface')).replace(
		/<!--[\s\S]*?-->/g,
		'',
	)
	expect.soft(html).toContain('level-2:scoped')
	expect.soft(html).toContain('rest:level-3:scoped')
	await hydrated(page)
	expect(await claimed(page, 'surface')).toMatchObject({ connected: true })
	await expect(page.getByTestId('surface-outer')).toHaveText('level-2:scoped')
	await expect(page.getByTestId('surface-inner')).toHaveText(
		'rest:level-3:scoped',
	)
	await page.getByRole('button', { name: 'Raise surface state' }).click()
	await expect(page.getByTestId('surface-inner')).toHaveText(
		'raised:level-3:scoped',
	)
	expect(warnings).toEqual([])
})
