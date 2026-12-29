import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// NavigationMenu (UI SDK): the server renders the landmark, the triggers and
// the links (a `keepMounted` panel's links too, for crawlers); hydrated, a
// trigger opens its panel.
test('NavigationMenu: the server renders the nav, triggers and links; hydrated, a trigger opens', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'navigation-menu')
	expect.soft(html).toMatch(/<nav[^>]*aria-label="Site sections"/)
	expect.soft(html).toMatch(/<button[^>]*aria-expanded="false"/)
	expect.soft(html).toMatch(/href="#section-one"/)
	expect.soft(html).toMatch(/aria-current="page"/)
	await hydrated(page)
	expect(await claimed(page, 'navigation-menu')).toMatchObject({
		connected: true,
	})
	const sections = page.getByRole('button', { name: 'Sections', exact: true })
	await sections.click()
	await expect(sections).toHaveAttribute('aria-expanded', 'true')
	await expect(page.getByRole('link', { name: 'Section one' })).toBeVisible()
	expect(warnings).toEqual([])
})
