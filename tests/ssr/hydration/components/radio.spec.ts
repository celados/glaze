import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

// RadioGroup (UI SDK): the server renders the radiogroup, the checked radio
// and the native radios, so a form submits before hydration; hydrated, the
// arrows check.
test('RadioGroup: the server renders roles, state and native radios; hydrated, arrows check', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'radio')
	expect.soft(html).toMatch(/role="radiogroup"/)
	expect.soft(html).toMatch(/<button[^>]*role="radio"[^>]*aria-checked="true"/)
	expect.soft(html).toMatch(/<input[^>]*type="radio"/)
	await hydrated(page)
	expect(await claimed(page, 'radio')).toMatchObject({ connected: true })
	const beta = page.getByRole('radio', { name: 'Beta' })
	await expect(beta).toHaveAttribute('aria-checked', 'true')
	await page.getByRole('radio', { name: 'Alpha' }).click()
	await expect(beta).toHaveAttribute('aria-checked', 'false')
	await page.keyboard.press('ArrowDown')
	await expect(beta).toHaveAttribute('aria-checked', 'true')
	expect(warnings).toEqual([])
})

test('a radio form submits natively before and after hydration', async ({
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
		await page.getByRole('button', { name: 'Save speed' }).click()
		await expect.poll(() => submitted.length).toBe(before + 1)
		return submitted.at(-1)
	}
	await held(page)
	expect(await save()).toEqual([['speed', 'express']])
	await held(page)
	await hydrateNow(page)
	await page.getByRole('radio', { name: 'Standard' }).click()
	expect(await save()).toEqual([['speed', 'standard']])
	expect(warnings).toEqual([])
})
