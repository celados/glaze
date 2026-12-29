import { expect, test, type Locator, type Page } from '@playwright/test'

import { collectErrors, openStory } from './story'

// A styled root must not let a controlled input that has not produced yet (an
// async subscription) suspend the owner that holds the subscription (which
// would rebuild and subscribe again, and the field never appears). UI SDK's
// roots render in a scope of their own (vercel-labs/ui#523, patched in the
// repack Glaze installs, `@celados/ui-sdk-solid`); these cases hold the styled
// layer to it. See stories/previews/pending-values-probe.tsx for the shape,
// which must keep the root directly in the editor's JSX. Run them on the
// production build (GLAZE_STORYBOOK_STATIC=true): Solid's development build
// gives every component a scope and hides a regression.
//
// Each case: pending (no field, one source) -> first value -> the field shows
// it -> a next value keeps the same element (and its focus) -> removal closes
// the one subscription: {sources: 1, mounts: 1, closes: 1}.

// Each component's cases are tests/storybook/pending-values/<module>.spec.ts
// (with its probe cases in stories/previews/pending-values/<module>.tsx); this
// file holds the procedure.

type Counts = { sources: number; mounts: number; closes: number }
export const counts = (page: Page, name: string) =>
	page.evaluate(
		(key) =>
			(globalThis as unknown as { __pendingValues: Record<string, Counts> })
				.__pendingValues[key],
		name,
	)

export type Case = {
	name: string
	/** The element that must not exist while the source is pending. */
	field: (section: Locator, page: Page) => Locator
	resolved: (section: Locator, page: Page) => Promise<void>
	/** Absent for overlays: their `open` stays true. */
	next?: (section: Locator, page: Page) => Promise<void>
	/** The root is a portaled overlay with no inline element: skip identity. */
	detached?: boolean
	/** The element focused before the next value; it must stay focused. */
	focus?: (section: Locator, page: Page) => Locator
}

export const value = (locator: Locator, expected: string) =>
	expect(locator).toHaveValue(expected)

export const story = 'probes--pending-values'

export async function run(page: Page, spec: Case) {
	const section = page.locator(`[data-case="${spec.name}"]`)
	// By text, not role: an open modal hides the page from the accessibility tree.
	const button = (label: string) =>
		section.locator('button', { hasText: `${label} ${spec.name}` })
	// The probe's own fallback, by the test id it owns: any status node a
	// control renders (a live value, an `<output>`) is the control's.
	const waiting = section.getByTestId('pending-fallback')
	await expect(waiting).toHaveText(`Waiting ${spec.name}`)
	await expect(spec.field(section, page)).toHaveCount(0)
	expect((await counts(page, spec.name)).sources).toBe(1)

	await button('Resolve').click()
	await spec.resolved(section, page)
	await expect(waiting).toHaveCount(0)

	// The editor's root element: it must survive the next value.
	const root = section.locator(':scope > div > *').first()
	const original = spec.detached ? undefined : await root.elementHandle()
	const focus = spec.focus?.(section, page)
	await focus?.focus()
	if (spec.next) {
		await button('Next').dispatchEvent('click')
		await spec.next(section, page)
	}
	if (focus) await expect(focus).toBeFocused()
	if (original)
		expect(
			await root.evaluate((node, before) => node === before, original),
		).toBe(true)

	// An open modal covers the page: dispatch, as a program would.
	await button('Remove').dispatchEvent('click')
	await expect(section.locator(':scope > div')).toHaveCount(0)
	await expect
		.poll(() => counts(page, spec.name))
		.toEqual({ sources: 1, mounts: 1, closes: 1 })
}

/**
 * A case whose controlled value is pending: one subscription, one field, same
 * element.
 */
export function pendingInput(spec: Case) {
	test.describe('pending controlled inputs', () => {
		test(`${spec.name}: one subscription, one field, same element`, async ({
			page,
		}) => {
			const errors = collectErrors(page)
			await openStory(page, story)
			await run(page, spec)
			expect(errors).toEqual([])
		})
	})
}

/** An overlay whose controlled `open` is pending: it opens once it resolves. */
export function pendingOverlay(spec: Case) {
	test.describe('pending controlled inputs', () => {
		test(`${spec.name}: opens once its pending open resolves`, async ({
			page,
		}) => {
			const errors = collectErrors(page)
			await openStory(page, story)
			await run(page, spec)
			expect(errors).toEqual([])
		})
	})
}
