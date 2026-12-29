import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

// Rating (UI SDK): the server renders the radios, the checked score, the
// star fill and the form input; hydrated, a press sets the score.
test('Rating: the server renders the radios and the score; hydrated, a press sets it', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'rating')
	expect
		.soft(html)
		.toMatch(/role="radiogroup"[^>]*aria-label="Rating controlled"/)
	expect
		.soft(html)
		.toMatch(
			/aria-checked="true"[^>]*aria-label="2 stars"|aria-label="2 stars"[^>]*aria-checked="true"/,
		)
	expect.soft(html).toMatch(/--rating-fill:\s*1/)
	await hydrated(page)
	expect(await claimed(page, 'rating')).toMatchObject({ connected: true })
	const rating = page.getByRole('radiogroup', { name: 'Rating controlled' })
	await rating.getByRole('radio', { name: '5 stars' }).click()
	await expect(rating.getByRole('radio', { name: '5 stars' })).toHaveAttribute(
		'aria-checked',
		'true',
	)
	expect(warnings).toEqual([])
})

test('a rating submits its score natively before and after hydration', async ({
	page,
}) => {
	const warnings = watchWarnings(page)
	const submitted: string[][][] = []
	await page.route('**/form-echo*', (route) => {
		submitted.push([...new URL(route.request().url()).searchParams])
		return route.fulfill({ contentType: 'text/html', body: '<p>saved</p>' })
	})
	const save = async () => {
		const before = submitted.length
		await page.getByRole('button', { name: 'Save rating' }).click()
		await expect.poll(() => submitted.length).toBe(before + 1)
		return submitted.at(-1)
	}
	await held(page)
	expect(await save()).toEqual([['stars', '4']])
	await held(page)
	await hydrateNow(page)
	await page
		.getByRole('radiogroup', { name: 'Rating in form' })
		.getByRole('radio', { name: '1 star' })
		.click()
	expect(await save()).toEqual([['stars', '1']])
	expect(warnings).toEqual([])
})
