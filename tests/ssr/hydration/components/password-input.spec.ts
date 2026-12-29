import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	hydrateNow,
	serverSection,
	watchWarnings,
} from '../hydration'

// Password Input (UI SDK): the server renders the password field in the box
// and the named toggle; hydrated, the toggle shows the password; the form
// submits it before and after hydration.
test('PasswordInput: the server renders the field and the toggle; hydrated, the toggle shows it', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'password-input')
	expect.soft(html).toMatch(/type="password"/)
	expect.soft(html).toMatch(/aria-label="Show password"/)
	expect.soft(html).toMatch(/aria-pressed="false"/)
	await hydrated(page)
	expect(await claimed(page, 'password-input')).toMatchObject({
		connected: true,
	})
	const field = page.getByLabel('Password in form', { exact: true })
	await page.getByRole('button', { name: 'Show password' }).click()
	await expect(field).toHaveAttribute('type', 'text')
	expect(warnings).toEqual([])
})

test('a password input submits natively before and after hydration', async ({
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
		await page.getByRole('button', { name: 'Save password' }).click()
		await expect.poll(() => submitted.length).toBe(before + 1)
		return submitted.at(-1)
	}
	await held(page)
	expect(await save()).toEqual([['password', 's3cret']])
	await held(page)
	await hydrateNow(page)
	await page.getByLabel('Password in form', { exact: true }).fill('n3w')
	expect(await save()).toEqual([['password', 'n3w']])
	expect(warnings).toEqual([])
})
