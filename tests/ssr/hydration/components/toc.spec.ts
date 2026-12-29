import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('Toc: the server draws the closed rail with the first section current; hydrated, it follows the pane and a link scrolls it', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'toc')
	expect.soft(html).toContain('aria-label="Table of contents"')
	expect.soft(html).toContain('href="#hyd-toc-intro"')
	expect.soft(html).toMatch(/href="#hyd-toc-intro"[^>]*aria-current="location"/)

	await hydrated(page)
	expect(await claimed(page, 'toc')).toMatchObject({ connected: true })

	const section = page.getByTestId('tocs')
	const nav = section.getByRole('navigation', { name: 'Table of contents' })
	const aside = page.getByTestId('hyd-toc-aside')
	for (const toc of [nav, aside])
		await expect(
			toc.getByRole('link', { name: 'Intro', exact: true }),
		).toHaveAttribute('aria-current', 'location')

	const pane = page.getByTestId('hyd-toc-scroll')
	await pane.evaluate((element) => {
		element.scrollTop = element.scrollHeight
	})
	for (const toc of [nav, aside])
		await expect(
			toc.getByRole('link', { name: 'Notes', exact: true }),
		).toHaveAttribute('aria-current', 'location')

	// A link scrolls the pane that holds the headings, and leaves the address alone.
	const url = page.url()
	await nav.getByRole('link', { name: 'Intro', exact: true }).focus()
	await page.keyboard.press('Enter')
	await expect
		.poll(() => pane.evaluate((element) => element.scrollTop))
		.toBeLessThan(2)
	await expect(
		nav.getByRole('link', { name: 'Intro', exact: true }),
	).toHaveAttribute('aria-current', 'location')
	expect(page.url()).toBe(url)

	expect(warnings).toEqual([])
})
