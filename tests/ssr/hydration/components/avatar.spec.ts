import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Avatar (UI SDK): the server renders a real `<img>` (the browser fetches it
// before hydration) and the fallback with the person's name; hydrated, the
// picture shows once loaded.
test('Avatar: the server renders the img and the named fallback; hydrated, the picture loads', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'avatar')
	expect.soft(html).toMatch(/<img[^>]*alt="Avatar picture"/)
	expect
		.soft(html)
		.toMatch(
			/data-slot="avatar-fallback"[^>]*>(?:(?!<\/span><\/span>).)*Avatar initials/s,
		)
	await hydrated(page)
	expect(await claimed(page, 'avatar')).toMatchObject({ connected: true })
	await expect(page.getByRole('img', { name: 'Avatar picture' })).toBeVisible()
	await expect(page.getByText('Avatar initials', { exact: true })).toHaveCount(
		1,
	)
	expect(warnings).toEqual([])
})
