import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('KeyCaps: server-renders platform-safe key caps; hydrated, conditional keys update', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'kbd')
	expect.soft(html).toContain('Esc')
	await hydrated(page)
	expect(await claimed(page, 'kbd')).toMatchObject({ connected: true })
	const caps = page.getByTestId('kbd-conditional')
	await expect(caps.locator('kbd')).toHaveCount(2)
	await page.getByRole('button', { name: 'Expand shortcut' }).click()
	await expect(caps.locator('kbd')).toHaveCount(3)
	expect(warnings).toEqual([])
})

test("KeyCaps: the server draws Apple caps unless ShortcutPlatform says otherwise; settled, the visitor's platform wins", async ({
	page,
	request,
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(Navigator.prototype, 'platform', {
			get: () => 'Linux x86_64',
		})
	})
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'kbd')
	expect(html).toMatch(
		/data-testid="kbd-default"[^>]*>(<!--[^>]*-->)*<kbd[^>]*>⌘</,
	)
	expect(html).toMatch(
		/data-testid="kbd-other"[^>]*>(<!--[^>]*-->)*<kbd[^>]*>Ctrl</,
	)
	await hydrated(page)
	expect(await claimed(page, 'kbd')).toMatchObject({ connected: true })
	await expect(
		page.getByTestId('kbd-default').locator('kbd').first(),
	).toHaveText('Ctrl')
	await expect(page.getByTestId('kbd-other').locator('kbd').first()).toHaveText(
		'Ctrl',
	)
	expect(warnings).toEqual([])
})
