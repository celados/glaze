import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Label (UI SDK): the server renders the `<label for>`; hydrated, the label
// names the radio group and a press focuses its checked radio.
test('Label: the server renders the label; hydrated, it names the group and a press reaches it', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'label')
	expect.soft(html).toMatch(/<label[^>]*for="server-plan"[^>]*>Server plan/)
	await hydrated(page)
	expect(await claimed(page, 'label')).toMatchObject({
		count: 1,
		connected: true,
	})
	await expect(
		page.getByRole('radiogroup', { name: 'Server plan' }),
	).toBeVisible()
	await page.getByText('Server plan').click()
	await expect(page.getByRole('radio', { name: 'Pro' })).toBeFocused()
	expect(warnings).toEqual([])
})
