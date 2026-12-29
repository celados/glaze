import type { Page } from '@playwright/test'

import { test } from '@playwright/test'

// The leak check every rebuilt component runs (docs/ui-sdk-migration/plan.md
// §5.3): mount, interact, unmount, then force a full garbage collection
// through CDP and count the component's elements that are still alive but
// detached. Chromium only.
//
// Hold no Playwright handle to an element across the unmount: a handle keeps
// its node alive (a heap snapshot shows it under "DevTools console") and reads
// as a leak. That includes `locator.elementHandle()`, `page.$()` and a
// `page.waitForFunction` whose predicate returns the element: return a boolean
// (`() => !!document.querySelector(...)`). Locators resolve per call and keep
// nothing. Select on `data-slot`: Solid keeps one detached copy of each JSX
// template, which matches a bare tag selector.

/**
 * Elements matching `selector` that are no longer in the document but still
 * reachable from the page's heap, after two forced collections.
 */
export async function detachedElements(page: Page, selector: string) {
	const cdp = await page.context().newCDPSession(page)
	try {
		await cdp.send('HeapProfiler.enable')
		await cdp.send('HeapProfiler.collectGarbage')
		await cdp.send('HeapProfiler.collectGarbage')
		const prototype = await cdp.send('Runtime.evaluate', {
			expression: 'Element.prototype',
		})
		const { objects } = await cdp.send('Runtime.queryObjects', {
			prototypeObjectId: prototype.result.objectId!,
			objectGroup: 'leak-check',
		})
		const { result, exceptionDetails } = await cdp.send(
			'Runtime.callFunctionOn',
			{
				objectId: objects.objectId!,
				// The prototypes themselves are in the list too; their getters throw.
				functionDeclaration: `function (selector) {
				return this.filter((node) => {
					try {
						return !node.isConnected && node.matches(selector)
					} catch {
						return false
					}
				}).length
			}`,
				arguments: [{ value: selector }],
				returnByValue: true,
			},
		)
		await cdp.send('Runtime.releaseObjectGroup', { objectGroup: 'leak-check' })
		if (exceptionDetails) throw new Error(exceptionDetails.text)
		return result.value as number
	} finally {
		await cdp.detach()
	}
}

/**
 * Skips a leak test on Storybook's dev server, which keeps every unmounted
 * story's DOM alive (Solid's dev registries); `bun run test` against the built
 * Storybook (`GLAZE_STORYBOOK_STATIC=true`, what CI runs) measures it.
 */
export async function skipOnDevServer(page: Page) {
	const dev = await page.evaluate(
		() => !!document.querySelector('script[src*="/@vite/client"]'),
	)
	test.skip(
		dev,
		'the dev server keeps unmounted DOM alive; run against the built Storybook (GLAZE_STORYBOOK_STATIC=true)',
	)
}
