import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('NavMenu: server-renders current route and badges; hydrated, route changes update aria-current', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'nav-menu')
	expect.soft(html).toContain('Overview')
	expect.soft(html).toContain('aria-current="page"')
	await hydrated(page)
	expect(await claimed(page, 'nav-menu')).toMatchObject({ connected: true })
	const nav = page.getByTestId('nav-menus')
	await expect(nav.getByRole('link', { name: 'Overview' })).toHaveAttribute(
		'aria-current',
		'page',
	)
	await page.getByRole('button', { name: 'Open settings route' }).click()
	await expect(nav.getByRole('link', { name: 'Settings' })).toHaveAttribute(
		'aria-current',
		'page',
	)
	expect(warnings).toEqual([])
})
