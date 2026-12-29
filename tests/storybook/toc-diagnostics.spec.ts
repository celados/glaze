import { expect, test } from '@playwright/test'

import { isAllowed } from '../diagnostics/allowlist'
import { openStory } from './story'

// Probes/TocDiagnostics: scrolling a Toc emits no Solid reactivity diagnostic
// outside the allowlist, and a router marking every same-page `#hash` link
// `data-active` changes nothing: only the section being read is current, only
// its row is drawn as current, and the mark rests on its bar.

test('a Toc scrolls without diagnostics and marks only the current section when a router marks every link', async ({
	page,
}) => {
	const diagnostics: string[] = []
	page.on('console', (message) => {
		const match = /\[([A-Z][A-Z_]{6,})\]/.exec(message.text())
		if (!match || message.type() === 'debug') return
		if (isAllowed({ code: match[1]! })) return
		diagnostics.push(message.text().split('\n')[0]!.slice(0, 200))
	})

	await openStory(page, 'probes--toc-diagnostics')
	const nav = page.getByRole('navigation', { name: 'Table of contents' })
	const links = nav.getByRole('link')
	await expect(links).toHaveCount(8)
	// The probe marked every link the way a router does.
	await expect
		.poll(() =>
			links.evaluateAll((nodes) =>
				nodes.every((node) => node.hasAttribute('data-active')),
			),
		)
		.toBe(true)

	const article = page.getByTestId('toc-probe-article')
	for (let step = 1; step <= 10; step++) {
		await article.evaluate((element, top) => {
			element.scrollTop = top
		}, step * 180)
		await page.waitForTimeout(120)
	}
	const last = links.last()
	await expect(last).toHaveAttribute('aria-current', 'location')
	await expect(nav.locator('[aria-current]')).toHaveCount(1)

	// Only the current row's label is drawn heavier (the weight is a variation axis).
	const weights = await nav
		.locator('[data-slot="toc-text"]')
		.evaluateAll((nodes) =>
			nodes.map((node) => getComputedStyle(node).fontVariationSettings),
		)
	expect(new Set(weights.slice(0, -1)).size).toBe(1)
	expect(weights.at(-1)).not.toBe(weights[0])
	// The mark's head and tail rest on the last bar.
	await expect
		.poll(() =>
			nav.evaluate((element) =>
				['--toc-head', '--toc-tail'].map((name) =>
					Math.round(Number.parseFloat(element.style.getPropertyValue(name))),
				),
			),
		)
		.toEqual([7, 7])

	await page.waitForTimeout(500)
	expect(diagnostics).toEqual([])
})
