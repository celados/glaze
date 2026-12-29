import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

// Number Input (UI SDK): the server renders the labelled input with its
// formatted value inside the control frame and the form input; hydrated, a
// step button steps it.
test('NumberInput: the server renders the input and its value; hydrated, a button steps it', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'number-input')
	expect.soft(html).toMatch(/data-slot="number-input-group"/)
	expect
		.soft(html)
		.toMatch(
			/data-frame-control[^>]*value="2"|value="2"[^>]*data-frame-control/,
		)
	expect.soft(html).toMatch(/value="\$1,500\.00"/)
	await hydrated(page)
	expect(await claimed(page, 'number-input')).toMatchObject({ connected: true })
	const input = page.getByRole('textbox', { name: 'Tickets controlled' })
	await expect(input).toHaveValue('2')
	await page.getByRole('button', { name: 'Increase' }).click()
	await expect(input).toHaveValue('3')
	expect(warnings).toEqual([])
})

test('a number input submits its number natively before and after hydration', async ({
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
		await page.getByRole('button', { name: 'Save budget' }).click()
		await expect.poll(() => submitted.length).toBe(before + 1)
		return submitted.at(-1)
	}
	await held(page)
	expect(await save()).toEqual([['budget', '1500']])
	await held(page)
	await hydrateNow(page)
	const budget = page.getByRole('textbox', { name: 'Budget' })
	await budget.fill('2000')
	// Enter would commit and submit the form natively; leaving commits.
	await budget.press('Tab')
	expect(await save()).toEqual([['budget', '2000']])
	expect(warnings).toEqual([])
})

// A scrub area's JSX handle is read once: one copy on the server, the same
// node after hydration, and no key miss.
test('NumberInputScrubArea: a JSX handle hydrates once', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'number-input')
	expect.soft(html.match(/<strong[^>]*>T<\/strong>/g)).toHaveLength(1)
	await held(page)
	const handle = page.getByTestId('tickets-scrub').locator('strong')
	await handle.evaluate((node) => {
		;(node as unknown as { serverNode: boolean }).serverNode = true
	})
	await hydrateNow(page)
	await expect(handle).toHaveCount(1)
	expect(
		await handle.evaluate(
			(node) => (node as unknown as { serverNode?: boolean }).serverNode,
		),
	).toBe(true)
	expect(warnings).toEqual([])
})
