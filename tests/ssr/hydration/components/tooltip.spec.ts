import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// The UI SDK Tooltip (docs/ui-sdk-migration/components/tooltip.md): the
// trigger renders on the server; the client claims it and shows the tooltip,
// which describes it, on hover.
test('Tooltip hydrates and describes its trigger', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const section = await serverSection(request, 'tooltip')
	expect(section).toMatch(/data-slot="tooltip-trigger"[^>]*>Save fixture/)

	await hydrated(page)
	const nodes = await claimed(page, 'tooltip')
	expect(nodes.count).toBeGreaterThanOrEqual(1)
	expect(nodes.connected).toBe(true)
	const trigger = page.getByRole('button', { name: 'Save fixture' })
	await trigger.scrollIntoViewIfNeeded()
	await trigger.hover()
	await expect(page.getByRole('tooltip')).toBeVisible()
	await expect(trigger).toHaveAccessibleDescription('Save the fixture')
	await page.keyboard.press('Escape')
	await expect(page.getByRole('tooltip')).toBeHidden()
	expect(warnings).toEqual([])
})
