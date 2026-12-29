import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Pagination (UI SDK): the server renders the landmark, the list, the current
// page, the steps at their ends and, with `getHref`, real links, so the pages
// work before JavaScript loads; hydrated, the pager claims those nodes and
// pages.
test('Pagination: the server renders the landmark, the current page and the links; hydrated, it pages', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'pagination')
	expect.soft(html).toMatch(/<nav[^>]*aria-label="Uncontrolled pages"/)
	expect.soft(html).toMatch(/<ul[^>]*role="list"/)
	// Page 1 is current, and Previous says it is disabled there.
	expect
		.soft(html)
		.toMatch(/data-slot="pagination-previous"[^>]*aria-disabled="true"/)
	expect.soft(html).toMatch(/aria-current="page"[^>]*>(<[^>]*>)*<span[^>]*>1</)
	// Links: every page and Previous carry their href; Next is at its end.
	expect.soft(html).toMatch(/<a[^>]*href="\/\?page=9"/)
	expect
		.soft(html)
		.toMatch(
			/<a[^>]*data-slot="pagination-previous"[^>]*href="\/\?page=9"|<a[^>]*href="\/\?page=9"[^>]*data-slot="pagination-previous"/,
		)
	expect
		.soft(html)
		.toMatch(
			/<a(?![^>]*href)[^>]*data-slot="pagination-next"[^>]*aria-disabled="true"/,
		)
	await hydrated(page)
	expect(await claimed(page, 'pagination')).toMatchObject({ connected: true })
	const pager = page.getByRole('navigation', {
		name: 'Uncontrolled pages',
		exact: true,
	})
	await pager.getByRole('button', { name: 'Next page' }).click()
	await expect(pager.locator('[aria-current="page"]')).toHaveText('2')
	const controlled = page.getByRole('navigation', {
		name: 'Controlled pages',
		exact: true,
	})
	await expect(controlled.locator('[aria-current="page"]')).toHaveText('4')
	await controlled.getByRole('button', { name: '5', exact: true }).click()
	await expect(controlled.locator('[aria-current="page"]')).toHaveText('5')
	expect(warnings).toEqual([])
})
