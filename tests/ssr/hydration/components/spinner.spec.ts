import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('Spinner: server-renders status and decorative variants; conditional size hydrates and updates', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'spinner')
	expect.soft(html).toContain('role="status"')
	expect.soft(html).toContain('aria-label="Loading"')
	expect.soft(html).toContain('aria-hidden="true"')
	await hydrated(page)
	expect(await claimed(page, 'spinner')).toMatchObject({ connected: true })
	const spinner = page.getByTestId('spinner-conditional')
	await expect(spinner).toHaveAttribute('aria-label', 'Loading')
	await page.getByRole('button', { name: 'Resize spinner' }).click()
	await expect(spinner).toHaveAttribute('aria-label', 'Syncing')
	expect(warnings).toEqual([])
})
