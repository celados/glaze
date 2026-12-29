import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Meter (UI SDK): the server renders the meter with its value and the fill's
// `--meter-value`; the client claims the server nodes; then a new reading
// updates it.
test('Meter: the server renders the value and the fill; hydration claims it; then a reading updates it', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'meter')
	expect.soft(html).toMatch(/role="meter"[^>]*aria-valuenow="40"/)
	expect.soft(html).toMatch(/--meter-value:\s*40%/)
	expect.soft(html).toContain('Server quota')
	expect.soft(html).toMatch(/data-slot="meter-value"[^>]*>40%</)
	await hydrated(page)
	expect(await claimed(page, 'meter')).toMatchObject({ connected: true })
	await page.getByRole('button', { name: 'Set meter 80' }).click()
	await expect(
		page.getByRole('meter', { name: 'Server quota' }),
	).toHaveAttribute('aria-valuenow', '80')
	expect(warnings).toEqual([])
})
