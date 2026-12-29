import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('Badge: server-renders solid, dot and ghost variants; conditional props hydrate and update', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'badge')
	expect.soft(html).toContain('Deployed')
	expect.soft(html).toContain('Beta')
	expect.soft(html).toContain('New')
	await hydrated(page)
	expect(await claimed(page, 'badge')).toMatchObject({ connected: true })
	const conditional = page.getByTestId('badge-conditional')
	const beforeClass = await conditional.getAttribute('class')
	await page.getByRole('button', { name: 'Toggle badge look' }).click()
	await expect
		.poll(() => conditional.getAttribute('class'))
		.not.toBe(beforeClass)
	expect(warnings).toEqual([])
})
