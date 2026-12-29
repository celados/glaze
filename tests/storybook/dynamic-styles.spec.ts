import { expect, test } from '@playwright/test'

import { collectErrors, storyUrl } from './story'

// Solid serializes dynamic styles with stylex.props(). @stylexjs/stylex 0.19.1
// kebab-cased the custom property name (`--x-grid-template-columns`) while the
// compiled rule reads `var(--x-gridTemplateColumns)`, so every multi-word dynamic
// style was silently dropped (fixed upstream in facebook/stylex#1711; patched in
// patches/). Assert the name the CSS reads, not only a value.
test('a multi-word dynamic style reaches the rule that reads it', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await page.goto(storyUrl('patterns-effects-preview-rail--default'))
	const track = page.locator('[style*="--x-gridTemplate"]').first()
	await expect(track).toHaveCount(1)
	const read = await track.evaluate((el) => {
		const inline = el.getAttribute('style') ?? ''
		const name = /(--x-gridTemplate(?:Columns|Rows))/.exec(inline)![1]
		const cs = getComputedStyle(el)
		return {
			name,
			value: cs.getPropertyValue(name).trim(),
			template: name.endsWith('Columns')
				? cs.gridTemplateColumns
				: cs.gridTemplateRows,
		}
	})
	expect(read.value).not.toBe('')
	expect(read.template).not.toBe('none')
	expect(errors).toEqual([])
})
