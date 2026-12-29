import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('Banner: server-renders parts and roles; conditional status and dismiss stay live after hydration', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'banner')
	expect.soft(html).toContain('Scheduled maintenance')
	expect.soft(html).toContain('Expect brief read-only windows.')
	expect.soft(html).toContain('role="status"')
	expect.soft(html).toContain('role="alert"')
	await hydrated(page)
	expect(await claimed(page, 'banner')).toMatchObject({ connected: true })
	const banner = page.getByTestId('banner-conditional')
	await expect(banner).toHaveAttribute('role', 'status')
	await page.getByRole('button', { name: 'Elevate banner' }).click()
	await expect(banner).toHaveAttribute('role', 'alert')
	await banner.getByRole('button', { name: 'Dismiss' }).click()
	await expect(
		page.getByTestId('banners').locator('> div:first-child'),
	).toHaveAttribute('inert', '')
	expect(warnings).toEqual([])
})
