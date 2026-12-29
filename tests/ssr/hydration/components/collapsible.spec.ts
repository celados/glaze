import { expect, test } from '../diagnostics'
import {
	claimed,
	held,
	hydrated,
	serverSection,
	watchWarnings,
} from '../hydration'

// Collapsible on UI SDK (docs/ui-sdk-migration/components/collapsible.md):
// closed, the server renders the trigger and no panel; open by default, the
// panel and its wiring; with `hiddenUntilFound`, the closed panel as
// `hidden="until-found"`, so find in page reaches it before hydration. The
// client claims those nodes, the open panel does not animate in, and the
// hydrated disclosures toggle.
test('Collapsible: the server renders the trigger, the open panel and the findable one; hydrated, they toggle', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'collapsible')
	expect
		.soft(html)
		.toMatch(
			/<button[^>]*aria-expanded="false"[^>]*>(?:(?!<\/button>).)*Closed disclosure/s,
		)
	expect.soft(html).not.toContain('Rendered on open.')
	expect
		.soft(html)
		.toMatch(
			/<button[^>]*aria-expanded="true"[^>]*>(?:(?!<\/button>).)*Open disclosure/s,
		)
	expect.soft(html).toMatch(/data-slot="collapsible-panel" id="[^"]+"/)
	// The server's open trigger controls its panel (UI SDK 0.1.0-beta.7,
	// docs/ui-sdk-migration/upstream/collapsible-server-aria-controls.issue.md).
	expect
		.soft(html)
		.toMatch(/aria-controls="[^"]+"[^>]*>(?:(?!<\/button>).)*Open disclosure/s)
	expect.soft(html).toContain('Disclosed by the server.')
	expect
		.soft(html)
		.toMatch(/hidden="until-found"[^>]*>(?:(?!<\/div>).)*Cardamom/s)

	// Before hydration: the open panel shows at its content's height (the
	// height variable is unset, so it is `auto`), the findable one is hidden.
	await held(page)
	const openPanel = page.getByText('Disclosed by the server.')
	await expect(openPanel).toBeVisible()
	expect((await openPanel.boundingBox())!.height).toBeGreaterThan(0)
	await expect(page.getByText('Cardamom and sea salt.')).toBeHidden()

	await hydrated(page)
	const nodes = await claimed(page, 'collapsible')
	expect(nodes.count).toBeGreaterThanOrEqual(8)
	expect(nodes.connected).toBe(true)
	// Open on its first paint: no enter motion after hydration.
	const panel = page
		.locator('[data-slot="collapsible-panel"]')
		.filter({ hasText: 'Disclosed by the server.' })
	expect(
		await panel.evaluate(
			(el) =>
				!el.hasAttribute('data-starting-style') &&
				el.getAnimations().length === 0,
		),
	).toBe(true)
	const open = page.getByRole('button', { name: 'Open disclosure' })
	await expect(open).toHaveAttribute(
		'aria-controls',
		(await panel.getAttribute('id'))!,
	)
	const closed = page.getByRole('button', { name: 'Closed disclosure' })
	await closed.click()
	await expect(closed).toHaveAttribute('aria-expanded', 'true')
	await expect(page.getByText('Rendered on open.')).toBeVisible()
	await open.click()
	await expect(open).toHaveAttribute('aria-expanded', 'false')
	await expect(page.getByText('Disclosed by the server.')).toHaveCount(0)
	expect(warnings).toEqual([])
})
