export type { Page } from '@playwright/test'
import { expect, test as base } from '@playwright/test'

import { fromBridge, isAllowed } from '../../diagnostics/allowlist'

export { expect }

/**
 * Wait until a dismissable layer is listening for outside pointerdowns.
 *
 * Zag registers the layer (which is what `--layer-index` reports) one animation
 * frame before `trackInteractOutside` attaches its `pointerdown` listener, and
 * that attach is itself deferred by a further frame plus a 0ms timer
 * (@zag-js/interact-outside). The layer metadata is therefore visible strictly
 * before the layer can be dismissed by a pointer: an outside click in that
 * window is silently dropped. Queued after the metadata
 * appears, two frames and a timer always land behind that attach.
 */
export async function outsideTrackingReady(
	page: import('@playwright/test').Page,
) {
	await page.evaluate(
		() =>
			new Promise<void>((resolve) =>
				requestAnimationFrame(() =>
					requestAnimationFrame(() => setTimeout(resolve, 0)),
				),
			),
	)
}

type Finding = {
	code: string
	severity: string
	message?: string
	loc?: string
	ownerPath?: string[]
}

// Every e2e test fails on a Solid diagnostic (stable codes from the dev runtime), not on
// console text, except what tests/diagnostics/allowlist.ts accepts (the same rule as the
// Storybook sweep). Production builds have no bridge, so the check is a no-op there.
export const test = base.extend<{
	solidDiagnostics: void
	manualFallback: boolean
	cpuThrottle: void
}>({
	manualFallback: [false, { option: true }],
	// Local slow-runner emulation: GLAZE_CPU_THROTTLE=<rate> applies CDP CPU throttling.
	cpuThrottle: [
		async ({ page }, use) => {
			const rate = Number(process.env.GLAZE_CPU_THROTTLE ?? 1)
			if (rate > 1) {
				const cdp = await page.context().newCDPSession(page)
				await cdp.send('Emulation.setCPUThrottlingRate', { rate })
			}
			await use()
		},
		{ auto: true },
	],
	solidDiagnostics: [
		async ({ page, manualFallback }, use, testInfo) => {
			await use()
			const findings = await page
				.evaluate(() => {
					const bridge = (
						globalThis as {
							__ARK_E2E_DIAGNOSTICS__?: {
								active(): boolean
								end(): { diagnostics: Finding[] }
							}
						}
					).__ARK_E2E_DIAGNOSTICS__
					return bridge?.active() ? bridge.end().diagnostics : null
				})
				.catch(() => null)
			if (findings) {
				// These fixtures intentionally reveal Loading, then resolve it from a test
				// button. Its duration measures automation speed, not application latency.
				const expected = (finding: Finding) =>
					manualFallback &&
					finding.code === 'FALLBACK_FLASH' &&
					finding.severity === 'info'
				const flashes = findings.filter(expected)
				if (flashes.length)
					await testInfo.attach('manual-fallback-diagnostics', {
						body: JSON.stringify(flashes),
						contentType: 'application/json',
					})
				expect(
					findings.filter(
						(finding) => !expected(finding) && !isAllowed(fromBridge(finding)),
					),
				).toEqual([])
			}
		},
		{ auto: true },
	],
})
