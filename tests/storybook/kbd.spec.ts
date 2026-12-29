import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// FF's key cap (registry/default/lib/key-cap.tsx:7 at 6e9d7f7) is one look at
// every density and corner setting: 18px tall, 2px corners (`rounded-[2px]`)
// and 11px type (`--fs-micro`, which no size setting redefines).

const settings: Record<string, string>[] = [
	{},
	{ size: 'compact' },
	{ shape: 'sharp' },
	{ shape: 'pill' },
	{ shape: 'none' },
	{ shape: 'large', size: 'compact' },
]

for (const globals of settings)
	test(`a cap keeps 18px, 2px corners and 11px type at ${JSON.stringify(globals)}`, async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, 'fluid-kbd--shortcuts', globals)
		const caps = page.locator('kbd kbd')
		await expect(caps.first()).toBeVisible()
		const looks = await caps.evaluateAll((els) =>
			els.map((el) => {
				const s = getComputedStyle(el)
				return {
					height: el.getBoundingClientRect().height,
					radius: s.borderTopLeftRadius,
					size: s.fontSize,
				}
			}),
		)
		expect(looks.length).toBeGreaterThan(4)
		for (const look of looks)
			expect(look).toEqual({ height: 18, radius: '2px', size: '11px' })
		expect(errors).toEqual([])
	})

// `KeyCaps` (FF lib/shortcut.tsx at 80c6f1f): UI SDK's syntax, one cap per key,
// for the visitor's platform once settled, with FF's labels (↵, Esc, Space,
// the arrows as glyphs everywhere). UI SDK reads `navigator.platform`.
const caps: Record<string, string[][]> = {
	MacIntel: [
		['⌘', 'K'],
		['⌘', '⇧', 'P'],
		['⌘', '↵'],
		['Esc'],
		['Space'],
		['⌥', '↑'],
		['⌘', '⇧', 'P'],
		['Page Up'],
	],
	'Linux x86_64': [
		['Ctrl', 'K'],
		['Ctrl', 'Shift', 'P'],
		['Ctrl', 'Enter'],
		['Esc'],
		['Space'],
		['Alt', '↑'],
		['⌘', '⇧', 'P'],
		['Page Up'],
	],
}

for (const [platform, expected] of Object.entries(caps))
	test(`a shortcut draws one cap per key with FF's labels on ${platform}`, async ({
		page,
	}) => {
		await page.addInitScript((name) => {
			Object.defineProperty(Navigator.prototype, 'platform', {
				get: () => name,
			})
		}, platform)
		const errors = collectErrors(page)
		await openStory(page, 'fluid-kbd--shortcuts')
		const groups = page.locator('div > kbd')
		await expect
			.poll(() =>
				groups.evaluateAll((els) =>
					els.map((el) => [...el.children].map((cap) => cap.textContent)),
				),
			)
			.toEqual(expected)
		// A symbol cap takes the sans face, a name the mono face.
		const faces = await groups
			.first()
			.locator('kbd')
			.evaluateAll((els) => els.map((el) => getComputedStyle(el).fontFamily))
		if (platform === 'MacIntel') expect(faces[0]).not.toBe(faces[1])
		expect(errors).toEqual([])
	})
