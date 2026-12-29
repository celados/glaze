import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Carousel (UI SDK): the server renders the named region, the slides and the
// first page's indicator selected (pages are explicit); hydrated, Next pages.
test('Carousel: the server renders the region, slides and the first indicator; hydrated, Next pages', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'carousel')
	expect.soft(html).toMatch(/aria-roledescription="carousel"/)
	expect
		.soft(html)
		.toMatch(
			/role="tab"[^>]*aria-selected="true"|aria-selected="true"[^>]*role="tab"/,
		)
	await hydrated(page)
	expect(await claimed(page, 'carousel')).toMatchObject({ connected: true })
	const section = page.getByTestId('hydration-carousel')
	const region = section.getByRole('region', { name: 'Server slides' })
	await region.getByRole('button', { name: 'Next slide' }).click()
	await expect(
		region.getByRole('tab', { selected: true }),
	).toHaveAccessibleName('Page 2')
	expect(warnings).toEqual([])
})
