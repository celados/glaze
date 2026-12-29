import { expect, test } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { openStory } from './story'

/** An unset role reads as this (stories/previews/palette-oracle-probe.tsx). */
const unsetSentinel = 'rgb(1, 2, 3)'

// The palette oracle (docs/color-regions.md, plan step 1). Every stock gray ×
// brand × mode (light, dark, system under a light and a dark color-scheme),
// the split placement (gray outside, brand inside), every brand nested in
// another brand and every gray in another gray (each must resolve as at the
// root: the nested cases join the same tables), and an app's own grayRoles
// + brandRoles, each probed through the CSS property a component sets
// (stories/previews/palette-oracle-probe.tsx). The baseline was recorded on
// the release before the palette groups existed, so the move of the page values
// into `palette` / `brandPalette` is proven not to change one resolved
// `colors`, `brand` or `surfaces` value. Neutral values must not depend on the
// brand and brand values not on the gray; the baseline stores each once.
//
// Re-record only for a deliberate change of a stock value:
// GLAZE_PALETTE_ORACLE=record bun run test tests/storybook/palette-oracle.spec.ts
const baselinePath = path.join(
	import.meta.dirname,
	'fixtures/palette-oracle.json',
)

type Values = Record<string, string>

/**
 * Composed brands whose roles named here are the page's ink, not their scale
 * (docs/theming.md, `signageRoles` in src/styles/brand-roles.stylex.ts): they
 * follow the gray by design, so they are compared per gray. Every other brand
 * role, theirs included, must not depend on the gray.
 */
const pageInk: Record<string, readonly string[]> = {
	signage: [
		'brand.controlOn',
		'brand.controlOnHover',
		'brand.controlOnForeground',
		'brand.focusRing',
		'brand.soft',
		'brand.softActive',
	],
}
type Baseline = {
	neutral: Record<string, Values>
	brand: Record<string, Values>
}

test('every stock gray, brand and mode resolves to the recorded values', async ({
	page,
}) => {
	test.setTimeout(120_000)
	await openStory(page, 'probes--palette-oracle')
	const cases = await page.evaluate(() => {
		const out: Record<string, Record<string, string>> = {}
		for (const node of document.querySelectorAll<HTMLElement>('[data-case]')) {
			const values: Record<string, string> = {}
			for (const probe of node.querySelectorAll<HTMLElement>(
				':scope > [data-key]',
			)) {
				const style = getComputedStyle(probe)
				const key = probe.dataset.key!
				values[key] = key.endsWith('.scheme')
					? style.colorScheme
					: style.backgroundColor
			}
			out[node.dataset.case!] = values
		}
		return out
	})
	const ids = Object.keys(cases)
	// Every catalog brand (the probe says how many: a brand added to
	// theme-catalog joins without editing this count). 6 grays × the brands +
	// 2 split grays × the brands + the brands nested in orange + 6 grays nested
	// in mauve + the app case, × 4 modes.
	const brandCount = Number(
		await page.locator('[data-brands]').getAttribute('data-brands'),
	)
	expect(brandCount).toBeGreaterThan(1)
	expect(ids.length).toBe(
		(6 * brandCount + 2 * brandCount + brandCount + 6 + 1) * 4,
	)

	// Split each case into its neutral half (colors, surfaces: keyed by gray and
	// mode) and its brand half (keyed by brand and mode).
	const split = (values: Values) => {
		const neutral: Values = {}
		const brand: Values = {}
		for (const [key, value] of Object.entries(values))
			(key.startsWith('brand.') ? brand : neutral)[key] = value
		return { neutral, brand }
	}
	const observed: Baseline = { neutral: {}, brand: {} }
	const mismatches: string[] = []
	const record = (
		table: Record<string, Values>,
		key: string,
		values: Values,
		id: string,
	) => {
		const seen = table[key]
		if (!seen) {
			table[key] = values
			return
		}
		for (const [name, value] of Object.entries(values))
			if (seen[name] !== value)
				mismatches.push(`${id} ${name}: ${value} (other cases: ${seen[name]})`)
	}
	const inked: Record<string, Values> = {}
	for (const [id, values] of Object.entries(cases)) {
		const [gray, brand, mode] = id.split('/')
		const { neutral, brand: roles } = split(values)
		record(observed.neutral, `${gray}/${mode}`, neutral, id)
		const ink: Values = {}
		for (const name of pageInk[brand!] ?? []) {
			ink[name] = roles[name]!
			delete roles[name]
		}
		record(observed.brand, `${brand}/${mode}`, roles, id)
		if (pageInk[brand!]) record(inked, `${gray}/${brand}/${mode}`, ink, id)
	}
	expect(mismatches, 'cases that should agree').toEqual([])

	if (process.env.GLAZE_PALETTE_ORACLE === 'record') {
		writeFileSync(baselinePath, `${JSON.stringify(observed, null, '\t')}\n`)
		return
	}
	const baseline = JSON.parse(readFileSync(baselinePath, 'utf8')) as Baseline
	const moved: { what: string; was: string; now: string }[] = []
	for (const half of ['neutral', 'brand'] as const)
		for (const [key, values] of Object.entries(baseline[half]))
			for (const [name, was] of Object.entries(values)) {
				const now = observed[half][key]?.[name] ?? 'nothing'
				if (now !== was) moved.push({ what: `${key} ${name}`, was, now })
			}
	// A build may write one color as `lab()` and another as `oklch()`: what counts is the color.
	const channels = await page.evaluate((colors) => {
		const probe = document.body.appendChild(document.createElement('i'))
		const read = (color: string) => {
			probe.style.color = ''
			probe.style.color = `color(from ${color} srgb r g b / alpha)`
			const text = probe.style.color && getComputedStyle(probe).color
			const [r, g, b, alpha = 1] = (
				text.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []
			).map(Number)
			return [r, g, b, alpha]
		}
		return colors.map(({ was, now }) => [read(was), read(now)])
	}, moved)
	const diff = moved.flatMap(({ what, was, now }, i) => {
		const [before, after] = channels[i]!
		const isSame = before!.every(
			(channel, n) =>
				channel !== undefined && Math.abs(channel - (after![n] ?? NaN)) < 0.001,
		)
		return isSame ? [] : [`${what}: ${was} → ${now}`]
	})
	expect(diff, 'resolved values that moved').toEqual([])

	// Roles added after the baseline (docs/color-regions.md, step 3) keep the
	// page as it was: the Switch thumb's white, and the region-only roles unset
	// so the marks, the pressed primary and the off Switch look as before. Only
	// the baseline's brands had a page before; a brand added since (a composed
	// brand such as `signage` sets these roles on purpose) is held by the
	// region oracle's contrast proofs instead.
	const added: string[] = []
	for (const [key, values] of Object.entries(observed.brand)) {
		if (!baseline.brand[key]) continue
		const expected = {
			'brand.controlOnForeground': 'rgb(255, 255, 255)',
			'brand.mark': unsetSentinel,
			'brand.markForeground': unsetSentinel,
			'brand.primaryActive': unsetSentinel,
			'brand.controlOff': unsetSentinel,
			'brand.controlOffHover': unsetSentinel,
			'brand.controlOffBorder': unsetSentinel,
			'brand.controlOffForeground': unsetSentinel,
		}
		for (const [name, value] of Object.entries(expected))
			if (values[name] !== value)
				added.push(`${key} ${name}: ${values[name]} (expected ${value})`)
	}
	expect(added, 'page values of the added roles').toEqual([])
})
