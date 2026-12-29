import type { APIRequestContext, Page } from '@playwright/test'

import { isAllowed } from '../../diagnostics/allowlist'
import { parseDiagnostic } from '../../diagnostics/sweep'
import { sectionId } from './fixture'

// Shared by the hydration specs (hydration.spec.ts and components/*.spec.ts).

type Fixture = { original: Record<string, Element[]> }

/** Hydration and error messages the page logs; throws on a page error. */
export function watchWarnings(page: Page) {
	const warnings: string[] = []
	page.on('console', (message) => {
		const text = message.text()
		const finding = parseDiagnostic(text, '')
		if (finding && isAllowed(finding)) return
		if (/hydrat|mismatch/i.test(text)) warnings.push(text)
		else if (message.type() === 'error') warnings.push(text)
	})
	page.on('pageerror', (error) => {
		throw error
	})
	return warnings
}

/** The server HTML of one fixture's section, from its marker to the next. */
export async function serverSection(request: APIRequestContext, name: string) {
	const html = await (await request.get('/')).text()
	const start = html.indexOf(`data-testid="${sectionId(name)}"`)
	if (start < 0)
		throw new Error(`no fixture section ${name} in the server HTML`)
	const next = html.indexOf('data-testid="hydration-', start + 1)
	return html.slice(start, next < 0 ? html.indexOf('</main>', start) : next)
}

/** Opens the page and waits for hydration. */
export async function hydrated(page: Page) {
	await page.goto('/')
	await page.waitForFunction(() => 'hydrationFixture' in window)
}

/** Opens the page on its server HTML only (`?hold`): nothing hydrated. */
export async function held(page: Page) {
	await page.goto('/?hold')
	if (await page.evaluate(() => 'hydrationFixture' in window))
		throw new Error('the page hydrated although it was held')
}

/** Hydrates a held page now. */
export async function hydrateNow(page: Page) {
	await page.evaluate(() =>
		(window as unknown as { hydrateNow: () => void }).hydrateNow(),
	)
	await page.waitForFunction(() => 'hydrationFixture' in window)
}

/** How many of a fixture's server nodes were saved, and whether all survive. */
export function claimed(page: Page, name: string) {
	return page.evaluate((name) => {
		const nodes = (window as unknown as { hydrationFixture: Fixture })
			.hydrationFixture.original[name]!
		return {
			count: nodes.length,
			connected: nodes.every((node) => node.isConnected),
		}
	}, name)
}

/** Every fixture's claimed server nodes, by fixture. */
export function claimedAll(page: Page) {
	return page.evaluate(() =>
		Object.fromEntries(
			Object.entries(
				(window as unknown as { hydrationFixture: Fixture }).hydrationFixture
					.original,
			).map(([name, nodes]) => [
				name,
				{
					count: nodes.length,
					connected: nodes.every((node) => node.isConnected),
				},
			]),
		),
	)
}

/** One frame's value from `sampleThroughHydration`. */
export type HydrationSample<T> = { hydrated: boolean; value: T }

/**
 * Samples `probe` on every animation frame from page load through hydration,
 * for a claim of the form "at no frame does X happen at hydration" (Tabs: the
 * indicator never slides). Call it before the page opens: the observer is an
 * init script, so it runs before any page script and a jump before or at
 * hydration is seen. It keeps sampling until the page has hydrated and `probe`
 * has returned a value after hydration, then `after` more frames, however many
 * frames load and hydration take (they depend on every fixture on the shared
 * page, not on the component). `probe` runs in the page, so it may not close
 * over test variables; it returns `null` on a frame with nothing to judge (no
 * box yet). `samples()` waits for the end and returns every value, in order;
 * the spec asserts on each.
 */
export async function sampleThroughHydration<T>(
	page: Page,
	probe: () => T | null,
	{ after = 40 }: { after?: number } = {},
) {
	await page.addInitScript(
		({ source, after }) => {
			// oxlint-disable-next-line typescript/no-implied-eval -- rebuilds a probe serialized from the test into the page
			const read = new Function(`return (${source})`)() as () => unknown
			const w = window as unknown as {
				__hydrationSamples: { hydrated: boolean; value: unknown }[]
				__hydrationSampled: boolean
			}
			const samples: { hydrated: boolean; value: unknown }[] = []
			w.__hydrationSamples = samples
			let left = -1
			const tick = () => {
				const hydrated = 'hydrationFixture' in window
				const value = read()
				if (value !== null && value !== undefined)
					samples.push({ hydrated, value })
				if (left < 0 && samples.some((sample) => sample.hydrated)) left = after
				if (left === 0) {
					w.__hydrationSampled = true
					return
				}
				if (left > 0) left--
				requestAnimationFrame(tick)
			}
			requestAnimationFrame(tick)
		},
		{ source: probe.toString(), after },
	)
	return {
		/** Every sampled value, once the window after hydration has passed. */
		async samples() {
			await page.waitForFunction(
				() =>
					(window as unknown as { __hydrationSampled?: boolean })
						.__hydrationSampled === true,
			)
			return page.evaluate(
				() =>
					(window as unknown as { __hydrationSamples: HydrationSample<T>[] })
						.__hydrationSamples,
			)
		},
	}
}
