import { expect, test } from '../diagnostics'
import { claimed, hydrated, serverSection, watchWarnings } from '../hydration'

// Button (UI SDK): server renders `<button>` and `<Button render={a}>` with
// icons, shortcut and loading `aria-busy`; hydrated in production, server nodes
// are claimed, the link's ref and onClick work, disabled links do not navigate,
// and external `loading` composes cleanly with UI SDK's async `onClick`.
test('Button: SSR and production hydration keep ref, onClick, loading, and render-to-<a> semantics', async ({
	page,
	request,
}) => {
	const warnings = watchWarnings(page)
	const html = await serverSection(request, 'button')
	expect
		.soft(html)
		.toMatch(
			/<button[^>]*data-slot="button"[^>]*type="button"[^>]*>.*Plain button/s,
		)
	expect
		.soft(html)
		.toMatch(
			/<a[^>]*data-slot="button"[^>]*href="#settings"[^>]*>.*Settings link/s,
		)
	expect
		.soft(html)
		.toMatch(/<button[^>]*aria-busy="true"[^>]*>.*Initially loading/s)
	expect.soft(html).toMatch(/<button[^>]*disabled[^>]*>.*Initially disabled/s)
	await hydrated(page)
	expect(await claimed(page, 'button')).toMatchObject({ connected: true })

	// Plain button click and reactive icon swap after hydration.
	const plain = page.getByRole('button', { name: 'Plain button' })
	const leadingBefore = await plain.locator('svg').first().innerHTML()
	await plain.click()
	await expect(page.getByTestId('button-clicks')).toHaveText('1')
	await page.getByRole('button', { name: 'Swap icon' }).click()
	await expect(plain.locator('svg')).toHaveCount(2)
	const leadingAfter = await plain.locator('svg').first().innerHTML()
	expect(leadingAfter).not.toBe(leadingBefore)

	// `<Button render={(p) => <a href="#settings" {...p} />}>`: ref points to
	// the exact hydrated `<a>` node, href stays intact, and onClick runs once.
	const link = page.getByRole('link', { name: 'Settings link' })
	await expect(link).toHaveAttribute('href', '#settings')
	const refCheck = await link.evaluate((el) => ({
		sameNode:
			(window as { __buttonLinkRef?: Element | null }).__buttonLinkRef === el,
		calls:
			(window as { __buttonLinkRefCalls?: number }).__buttonLinkRefCalls ?? 0,
	}))
	expect(refCheck.sameNode).toBe(true)
	expect(refCheck.calls).toBe(1)
	await link.click()
	await expect(page.getByTestId('link-clicks')).toHaveText('1')

	// Disabled link cannot navigate or fire onClick.
	const disabledLink = page
		.locator('[data-testid="buttons"] a')
		.filter({ hasText: 'Disabled link' })
	await expect(disabledLink).toHaveAttribute('aria-disabled', 'true')
	const hashBefore = await page.evaluate(() => location.hash)
	await disabledLink.click({ force: true })
	expect(await page.evaluate(() => location.hash)).toBe(hashBefore)
	await expect(page.getByTestId('disabled-link-clicks')).toHaveText('0')

	// Overlapping external `loading` + UI SDK async `onClick`: `aria-busy`
	// stays `"true"` until both finish.
	const loadingButton = page.getByRole('button', { name: 'Loading button' })
	const toggleLoading = page.getByRole('button', {
		name: 'Toggle external loading',
	})
	await loadingButton.click()
	await expect(loadingButton).toHaveAttribute('aria-busy', 'true')
	await expect(loadingButton).toHaveAttribute('data-pending', '')
	await toggleLoading.click()
	await expect(loadingButton).toHaveAttribute('aria-busy', 'true')
	// End external loading while async onClick is still pending: stays busy.
	await toggleLoading.click()
	await expect(loadingButton).toHaveAttribute('aria-busy', 'true')
	// Settle async onClick: returns to idle.
	await page.evaluate(() =>
		(window as { __buttonSettle?: () => void }).__buttonSettle?.(),
	)
	await expect(loadingButton).not.toHaveAttribute('aria-busy', 'true')

	// External loading alone: sets aria-busy and aria-disabled, blocks click.
	await toggleLoading.click()
	await expect(loadingButton).toHaveAttribute('aria-busy', 'true')
	await expect(loadingButton).toHaveAttribute('aria-disabled', 'true')
	await toggleLoading.click()
	await expect(loadingButton).not.toHaveAttribute('aria-busy', 'true')

	expect(warnings).toEqual([])
})
