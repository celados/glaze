import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Timeline (UI SDK): the server renders the list, each item's name and
// description, the current step and the ticks; hydrated, the arrows move
// between the steps.
test('Timeline: the server renders the list, names and the current step; hydrated, arrows move', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'timeline')
	expect
		.soft(html)
		.toMatch(
			/role="list"[^>]*aria-label="Stages"|aria-label="Stages"[^>]*role="list"/,
		)
	expect
		.soft(html)
		.toMatch(
			/role="listitem"[^>]*aria-current="step"|aria-current="step"[^>]*role="listitem"/,
		)
	expect.soft(html).toMatch(/<time[^>]*datetime="2026-11-01"/)
	expect.soft(html).toMatch(/data-slot="timeline-marker"[^>]*data-complete/)
	await hydrated(page)
	expect(await claimed(page, 'timeline')).toMatchObject({ connected: true })
	const current = page.getByRole('listitem', { name: 'Stage B' })
	await expect(current).toHaveAttribute('aria-current', 'step')
	await current.focus()
	await page.keyboard.press('ArrowDown')
	await expect(page.getByRole('listitem', { name: 'Stage C' })).toBeFocused()
	expect(warnings).toEqual([])
})
