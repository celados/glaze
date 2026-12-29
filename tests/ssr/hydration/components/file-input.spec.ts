import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// File Input (UI SDK): the server renders the zone, the browse button and the
// named native input; hydrated, the browse button opens the file chooser.
// (A chosen file's row is the Storybook spec's: UI SDK's FileInputItem warns
// in dev builds, vercel-labs/ui#579.)
test('FileInput: the server renders the zone and its form input; hydrated, Browse opens the chooser', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'file-input')
	expect.soft(html).toMatch(/Browse files/)
	expect.soft(html).toMatch(/type="file"/)
	expect.soft(html).toMatch(/name="attachments"/)
	await hydrated(page)
	expect(await claimed(page, 'file-input')).toMatchObject({ connected: true })
	const section = page.getByTestId('file-inputs')
	const [chooser] = await Promise.all([
		page.waitForEvent('filechooser'),
		section.getByRole('button', { name: 'Browse files' }).click(),
	])
	expect(chooser.isMultiple()).toBe(true)
	await expect(page.getByTestId('file-input-value')).toHaveText('none')
	expect(warnings).toEqual([])
})
