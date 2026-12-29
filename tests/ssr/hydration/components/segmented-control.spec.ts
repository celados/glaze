import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// SegmentedControl (UI SDK): the server renders the radiogroup, the checked
// item and the native radios; hydrated, the arrows check and the pill follows.
test('SegmentedControl: the server renders roles and the checked item; hydrated, arrows check', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'segmented-control')
	expect
		.soft(html)
		.toMatch(
			/role="radiogroup"[^>]*aria-label="Segments"|aria-label="Segments"[^>]*role="radiogroup"/,
		)
	expect.soft(html).toMatch(/<button[^>]*role="radio"[^>]*aria-checked="true"/)
	expect.soft(html).toMatch(/data-slot="segmented-control-indicator"/)
	await hydrated(page)
	expect(await claimed(page, 'segmented-control')).toMatchObject({
		connected: true,
	})
	const b = page.getByRole('radio', { name: 'Segment B' })
	await expect(b).toBeChecked()
	await b.focus()
	await page.keyboard.press('ArrowLeft')
	await expect(page.getByRole('radio', { name: 'Segment A' })).toBeChecked()
	expect(warnings).toEqual([])
})
