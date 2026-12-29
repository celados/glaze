import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// The UI SDK Popover (docs/ui-sdk-migration/components/popover.md): closed, the
// server renders only the trigger; open by default, it renders the panel with
// its name and description wired, and the client claims those nodes, puts the
// panel in the top layer and keeps it working.
test('Popover hydrates closed and open by default', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const section = await serverSection(request, 'popover')
	expect(section).toMatch(
		/<button[^>]*data-slot="popover-trigger"[^>]*>Closed popover/,
	)
	expect(section).not.toContain('Closed panel')
	// Open by default: the panel, named and described, already in the HTML.
	expect(section).toMatch(
		/data-slot="popover-content"[^>]*role="dialog"|role="dialog"[^>]*data-slot="popover-content"/,
	)
	expect(section).toContain('Open panel')
	expect(section).toMatch(/aria-labelledby="[^"]+"/)
	expect(section).toMatch(/aria-expanded="true"/)

	await hydrated(page)
	// The server's trigger and panel nodes are the ones on the page now.
	const nodes = await claimed(page, 'popover')
	expect(nodes.count).toBeGreaterThanOrEqual(4)
	expect(nodes.connected).toBe(true)
	const open = page.getByRole('dialog', { name: 'Open panel' })
	await expect(open).toBeVisible()
	await expect(open).toHaveAccessibleDescription('Rendered by the server.')
	await expect
		.poll(() => open.evaluate((el) => el.matches(':popover-open')))
		.toBe(true)
	// The panel is in the top layer, placed at its trigger: fixtures above
	// this one on the shared page can put both below the fold, where scrolling
	// the panel itself cannot reach it. Scroll the trigger, the panel follows.
	await page
		.getByRole('button', { name: 'Open popover' })
		.scrollIntoViewIfNeeded()
	await open.getByRole('button', { name: 'Done' }).click()
	await expect(open).toBeHidden()
	await page.getByRole('button', { name: 'Closed popover' }).click()
	const closed = page.getByRole('dialog', { name: 'Closed panel' })
	await expect(closed).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(closed).toBeHidden()
	await expect(
		page.getByRole('button', { name: 'Closed popover' }),
	).toBeFocused()
	expect(warnings).toEqual([])
})
