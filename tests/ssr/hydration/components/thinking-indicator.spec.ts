import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('ThinkingIndicator: server-renders announcement and glyph; conditional icon and size hydrate', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'thinking-indicator')
	expect.soft(html).toContain('Thinking…')
	expect.soft(html).toContain('Analyzing')
	await hydrated(page)
	expect(await claimed(page, 'thinking-indicator')).toMatchObject({
		connected: true,
	})
	const indicator = page.getByTestId('thinking-conditional')
	await expect(indicator.locator('svg')).toHaveCount(1)
	await page.getByRole('button', { name: 'Compact thinking' }).click()
	await expect(indicator.locator('svg')).toHaveCount(0)
	expect(warnings).toEqual([])
})
