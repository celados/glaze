import { expect, test } from '../diagnostics'
import { hydrated, serverSection } from '../hydration'

// Number motion: the server renders the settled values, and a hydrated
// AnimatedNumber keeps its value instead of counting up from 0 (#293).
test('number motion: the server renders settled values; hydration does not count up', async ({
	page,
	request,
}) => {
	expect(await serverSection(request, 'text-motion')).toContain('1,234')
	await hydrated(page)
	// Every text it shows after hydration, not a retried assertion (a count-up
	// ends on the same value).
	const shown = await page.getByTestId('animated-number').evaluate(
		(node) =>
			new Promise<(string | null)[]>((resolve) => {
				const seen = [node.textContent]
				const observer = new MutationObserver(() => seen.push(node.textContent))
				observer.observe(node, {
					childList: true,
					characterData: true,
					subtree: true,
				})
				setTimeout(() => {
					observer.disconnect()
					resolve(seen)
				}, 1500)
			}),
	)
	expect(new Set(shown)).toEqual(new Set(['1,234']))
	await expect(page.getByTestId('number-ticker')).toContainText('4')
	await expect(page.getByTestId('digit-swap')).toContainText('19')
})
