import { expect, test } from '../diagnostics'
import { hydrated, serverSection, watchWarnings } from '../hydration'

// The UI SDK Toast (docs/ui-sdk-migration/components/toast.md): with no
// toasts the server renders no empty landmark; after hydration a toast shows
// in the region, named and described.
test('ToastRegion hydrates empty and shows a toast', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const section = await serverSection(request, 'toast')
	expect(section).toContain('Show fixture toast')
	expect(section).not.toContain('Fixture toast<')

	await hydrated(page)
	await page.getByRole('button', { name: 'Show fixture toast' }).click()
	const region = page.getByRole('region', { name: 'Fixture notifications' })
	await expect(region).toBeVisible()
	const toast = region
		.getByRole('listitem')
		.filter({ hasText: 'Fixture toast' })
	await expect(toast).toBeVisible()
	await expect(toast).toHaveAccessibleName('Fixture toast')
	await expect(toast).toHaveAccessibleDescription('After hydration')
	expect(warnings).toEqual([])
})
