import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('StatFlow: server-renders label and initial value; hydrated, value updates cleanly', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'stat-flow')
	expect.soft(html).toContain('Active users')
	await hydrated(page)
	expect(await claimed(page, 'stat-flow')).toMatchObject({ connected: true })
	const stat = page.getByTestId('stat-flow-conditional')
	await expect(stat).toContainText('Active users')
	await expect(stat.getByRole('img')).toHaveAttribute('aria-label', '$1,240/mo')
	await page.getByRole('button', { name: 'Update stat' }).click()
	await expect(stat.getByRole('img')).toHaveAttribute('aria-label', '$4,820/mo')
	expect(warnings).toEqual([])
})
