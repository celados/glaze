import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

test('Marquee: server-renders primary and inert copy; conditional orientation and pause hydrate', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'marquee')
	expect.soft(html).toContain('Acme')
	expect.soft(html).toContain('inert')
	await hydrated(page)
	expect(await claimed(page, 'marquee')).toMatchObject({ connected: true })
	const marquee = page.getByTestId('marquee-conditional')
	const beforeClass = await marquee.getAttribute('class')
	await page.getByRole('button', { name: 'Pause vertical marquee' }).click()
	await expect.poll(() => marquee.getAttribute('class')).not.toBe(beforeClass)
	expect(warnings).toEqual([])
})
