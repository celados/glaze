import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

// OTP Input (UI SDK): the server renders the input with the code and a slot
// per character; hydrated, typing fills the slots; the form submits the code
// before and after hydration.
test('OTPInput: the server renders the input and the slots; hydrated, typing fills them', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'otp-input')
	expect.soft(html).toMatch(/autocomplete="one-time-code"/)
	expect.soft((html.match(/data-slot="otp-input-slot"/g) ?? []).length).toBe(4)
	await hydrated(page)
	expect(await claimed(page, 'otp-input')).toMatchObject({ connected: true })
	const input = page.getByRole('textbox', { name: 'Code in form' })
	await input.focus()
	await page.keyboard.press('End')
	await page.keyboard.press('Backspace')
	await page.keyboard.type('9')
	await expect(input).toHaveValue('1239')
	await expect(page.locator('[data-slot="otp-input-slot"]').nth(3)).toHaveText(
		'9',
	)
	expect(warnings).toEqual([])
})

test('an OTP input submits its code natively before and after hydration', async ({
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
		await page.getByRole('button', { name: 'Save code' }).click()
		await expect.poll(() => submitted.length).toBe(before + 1)
		return submitted.at(-1)
	}
	await held(page)
	expect(await save()).toEqual([['code', '1234']])
	await held(page)
	await hydrateNow(page)
	await page.getByRole('textbox', { name: 'Code in form' }).fill('5678')
	expect(await save()).toEqual([['code', '5678']])
	expect(warnings).toEqual([])
})
