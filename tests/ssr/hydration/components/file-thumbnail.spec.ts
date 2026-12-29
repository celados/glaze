import { expect, test } from '../diagnostics'
import { held, hydrateNow, watchWarnings } from '../hydration'

// A remote image that fails before hydration attaches `onError` (the server's
// `<img>` loads as soon as the HTML arrives) still falls back to the glyph.
test('FileThumbnail: an image that failed before hydration shows the document glyph', async ({
	page,
}) => {
	const warnings = watchWarnings(page)
	await held(page)
	const thumbnail = page.getByTestId('broken-thumbnail')
	const image = thumbnail.locator('img')
	await expect(image).toHaveCount(1)
	await expect
		.poll(() =>
			image.evaluate(
				(node: HTMLImageElement) => node.complete && node.naturalWidth === 0,
			),
		)
		.toBe(true)
	await hydrateNow(page)
	await expect(thumbnail.locator('img')).toHaveCount(0)
	await expect(
		thumbnail.getByRole('img', { name: 'Expired upload' }),
	).toBeVisible()
	expect(warnings).toEqual([])
})
