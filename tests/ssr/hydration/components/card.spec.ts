import { expect, test } from '../diagnostics'
import { hydrated, watchWarnings } from '../hydration'

// The image card renders its column on both sides (the server reads the image
// part from markup), and a trimmed inline title keeps its descenders.
test('Card: the image card keeps its image and header column; the title keeps its descenders', async ({
	page,
}) => {
	const warnings = watchWarnings(page)
	await hydrated(page)
	const section = page.getByTestId('hydration-card')
	// The image is a direct child of its card; the CardHeader itself (by
	// identity, not its text) sits in the column beside it.
	const card = section.locator('img').locator('..')
	await expect(section.locator('img')).toHaveCount(1)
	await expect(card.locator(':scope > img')).toHaveCount(1)
	await expect(
		card.locator(':scope > div > [data-testid="paperplane-header"]'),
	).toHaveCount(1)
	const title = section.getByText('Paperplane CRM').last()
	expect(await title.evaluate((node) => getComputedStyle(node).overflowY)).toBe(
		'visible',
	)
	await expect(section.getByTestId('bakery')).toHaveCSS(
		'padding-inline-start',
		'14px',
	)
	expect(warnings).toEqual([])
})
