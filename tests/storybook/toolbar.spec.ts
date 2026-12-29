import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Toolbar on UI SDK (docs/ui-sdk-migration/components/toolbar.md): the look,
// actions, a menu and a tooltip through `render`, links, and where the app's
// attributes land. Keyboard, focus and ARIA scenarios are the conformance
// contract (tests/conformance/toolbar.contract.ts).

const story = (name: string) => `fluid-toolbar--${name}`

async function open(page: Page, name: string) {
	const errors = collectErrors(page)
	await openStory(page, story(name))
	return () => expect(errors).toEqual([])
}

const css = (target: Locator, property: string) =>
	target.evaluate(
		(node, name) => getComputedStyle(node).getPropertyValue(name),
		property,
	)
const box = async (target: Locator) => (await target.boundingBox())!
const log = (page: Page) => page.locator('[data-readout="log"]')

test('a row of ghost buttons with hairlines across between sets', async ({
	page,
}) => {
	const done = await open(page, 'basic')
	const bar = page.getByRole('toolbar', { name: 'Formatting' })
	const undo = bar.getByRole('button', { name: 'Undo' })
	const redo = bar.getByRole('button', { name: 'Redo' })
	const u = await box(undo)
	const r = await box(redo)
	expect(u.width).toBe(u.height)
	expect(Math.abs(u.y - r.y)).toBeLessThan(1)
	expect(await css(undo, 'background-color')).toBe('rgba(0, 0, 0, 0)')
	const lines = bar.getByRole('separator')
	await expect(lines).toHaveCount(2)
	for (const line of await lines.all()) {
		await expect(line).toHaveAttribute('aria-orientation', 'vertical')
		const b = await box(line)
		expect(b.width).toBe(1)
		expect(b.height).toBeGreaterThan(u.height / 2)
	}
	await bar.getByRole('button', { name: 'Insert link' }).click()
	await expect(log(page)).toHaveText('Insert link')
	await bar.getByRole('button', { name: 'Bold' }).click()
	await expect(log(page)).toHaveText('Bold on')
	expect(await css(bar, 'box-shadow')).toBe('none')
	done()
})

/** Whether the highlight has settled on the item's box, sampled before it can unmount. */
function highlightOver(item: Locator) {
	return item.evaluate((node) => {
		const highlights = node
			.closest('[role="toolbar"]')
			?.querySelectorAll('[data-slot="fluid-hover-highlight"]')
		const highlight = highlights?.[highlights.length - 1]
		if (!highlight || getComputedStyle(highlight).opacity === '0') return false
		const a = highlight.getBoundingClientRect()
		const b = node.getBoundingClientRect()
		return (
			Math.abs(a.x - b.x) < 1 &&
			Math.abs(a.y - b.y) < 1 &&
			Math.abs(a.width - b.width) < 1 &&
			Math.abs(a.height - b.height) < 1
		)
	})
}

test('outline by default: a 1px frame, 4px in, corners nested around the buttons', async ({
	page,
}) => {
	const done = await open(page, 'basic')
	const bar = page.getByRole('toolbar', { name: 'Formatting' })
	const undo = bar.getByRole('button', { name: 'Undo' })
	expect(await css(bar, 'border-top-width')).toBe('1px')
	expect(await css(bar, 'padding-top')).toBe('4px')
	const outer = Number.parseFloat(await css(bar, 'border-top-left-radius'))
	const inner = Number.parseFloat(await css(undo, 'border-top-left-radius'))
	expect(outer).toBe(inner + Math.min(inner * 100, 5))
	done()
})

test('ghost drops the frame', async ({ page }) => {
	const done = await open(page, 'ghost')
	const bar = page.getByRole('toolbar', { name: 'Formatting' })
	expect(await css(bar, 'border-top-width')).toBe('0px')
	expect(await css(bar, 'padding-top')).toBe('0px')
	expect(await css(bar, 'box-shadow')).toBe('none')
	done()
})

test('one highlight glides under the hovered item; the button paints nothing of its own', async ({
	page,
}) => {
	const done = await open(page, 'basic')
	const bar = page.getByRole('toolbar', { name: 'Formatting' })
	const undo = bar.getByRole('button', { name: 'Undo' })
	const italic = bar.getByRole('button', { name: 'Italic' })
	await undo.hover()
	await expect.poll(() => highlightOver(undo)).toBe(true)
	expect(await css(undo, 'background-color')).toBe('rgba(0, 0, 0, 0)')
	await italic.hover()
	await expect.poll(() => highlightOver(italic)).toBe(true)
	expect(await css(italic, 'background-color')).toBe('rgba(0, 0, 0, 0)')
	await expect(bar.locator('[data-slot="fluid-hover-highlight"]')).toHaveCount(
		1,
	)
	done()
})

test('a pressed toggle is never lit and reads in the foreground', async ({
	page,
}) => {
	const done = await open(page, 'groups')
	const left = page.getByRole('button', { name: 'Left' })
	const center = page.getByRole('button', { name: 'Center' })
	await expect(left).toHaveAttribute('aria-pressed', 'true')
	await center.hover()
	await expect.poll(() => highlightOver(center)).toBe(true)
	await left.hover()
	await expect(left).not.toHaveAttribute('data-fluid-hover-active')
	await expect.poll(() => highlightOver(left)).toBe(false)
	// Pressed, the toggle reads in the foreground, as a hovered one does.
	await center.hover()
	await expect.poll(() => highlightOver(center)).toBe(true)
	await expect
		.poll(
			async () => (await css(left, 'color')) === (await css(center, 'color')),
		)
		.toBe(true)
	done()
})

for (const [globals, length] of [
	[{}, 20],
	[{ size: 'compact' }, 16],
] as const)
	test(`a separator is a 1px line ${length}px long, 4px from its neighbours at ${JSON.stringify(globals)}`, async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, story('basic'), globals)
		const line = page.getByRole('separator').first()
		const b = await box(line)
		expect(b.width).toBe(1)
		expect(b.height).toBe(length)
		expect(await css(line, 'margin-left')).toBe('4px')
		expect(await css(line, 'margin-right')).toBe('4px')
		expect(errors).toEqual([])
	})

test('a glyph button names itself with its tooltip, which shows the shortcut in caps', async ({
	page,
}) => {
	const done = await open(page, 'basic')
	const undo = page.getByRole('button', { name: 'Undo' })
	await expect(undo).toHaveAttribute('aria-keyshortcuts', /^(Meta|Control)\+Z$/)
	await undo.hover()
	const tip = page.getByRole('tooltip')
	await expect(tip).toHaveAttribute('data-side', 'top')
	const caps = tip.locator('[data-slot="tooltip-shortcut"] > kbd')
	await expect(caps).toHaveCount(2)
	await expect(caps.last()).toHaveText('Z')
	// FF's 8px between the bar's button and its bubble.
	const [t, u] = [await box(tip), await box(undo)]
	expect(Math.round(u.y - (t.y + t.height))).toBe(8)
	done()
})

test('a vertical toolbar opens its tooltips on the right', async ({ page }) => {
	const done = await open(page, 'vertical')
	const draw = page.getByRole('button', { name: 'Draw' })
	await draw.hover()
	const tip = page.getByRole('tooltip')
	await expect(tip).toHaveAttribute('data-side', 'right')
	await expect(tip.locator('[data-slot="tooltip-shortcut"] > kbd')).toHaveText([
		'P',
	])
	done()
})

test('a text button shows its shortcut at the end; a described glyph button keeps its label', async ({
	page,
}) => {
	const done = await open(page, 'shortcuts')
	const save = page.getByRole('button', { name: /^Save/ })
	const caps = save.locator('kbd kbd')
	await expect(caps).toHaveCount(2)
	await expect(caps.last()).toHaveText('S')
	// The caps sit as close to the edge as a glyph: 12px, not a label's 16.
	expect(await css(save, 'padding-right')).toBe('12px')
	const share = page.getByRole('button', { name: 'Share', exact: true })
	await share.hover()
	await expect(page.getByRole('tooltip')).toHaveText('Share with your team')
	done()
})

test('surface raises the bar on the card surface', async ({ page }) => {
	const done = await open(page, 'surface')
	const bar = page.getByRole('toolbar', { name: 'Formatting' })
	expect(await css(bar, 'box-shadow')).not.toBe('none')
	expect(await css(bar, 'padding-top')).toBe('4px')
	done()
})

test('a menu through a toolbar button: choosing returns focus to the trigger', async ({
	page,
}) => {
	const done = await open(page, 'with-menu')
	const share = page.getByRole('button', { name: 'Share' })
	await expect(share).toHaveAttribute('aria-haspopup', 'menu')
	await share.click()
	await page.getByRole('menuitem', { name: 'Copy link' }).click()
	await expect(log(page)).toHaveText('Shared by link')
	await expect(share).toBeFocused()
	done()
})

test('a disabled button keeps the pointer for its tooltip and ignores presses', async ({
	page,
}) => {
	const done = await open(page, 'disabled')
	const archive = page.getByRole('button', { name: 'Archive' })
	await expect(archive).toHaveAttribute('aria-disabled', 'true')
	expect(await css(archive, 'opacity')).toBe('0.5')
	expect(await css(archive, 'pointer-events')).toBe('auto')
	await archive.hover()
	await expect(page.getByRole('tooltip')).toHaveText(
		'Archiving is off for this inbox',
	)
	// The hover look skips a disabled button.
	expect(await css(archive, 'color')).toBe(
		await css(page.getByRole('button', { name: 'Up' }), 'color'),
	)
	// Playwright waits for an aria-disabled element to enable; a user can press.
	await archive.click({ force: true })
	await page.getByRole('button', { name: 'Delete' }).click({ force: true })
	await expect(log(page)).toHaveText('none')
	await page.getByRole('button', { name: 'Reply' }).click()
	await expect(log(page)).toHaveText('Reply')
	done()
})

test('a link looks like the buttons and Enter follows it', async ({ page }) => {
	const done = await open(page, 'links')
	const docs = page.getByRole('link', { name: 'Docs' })
	await docs.focus()
	await page.keyboard.press('Enter')
	await expect.poll(() => page.evaluate(() => location.hash)).toBe('#docs')
	expect((await box(docs)).height).toBe(
		(await box(page.getByRole('link', { name: 'Changelog' }))).height,
	)
	done()
})

test('a field is as tall as the buttons', async ({ page }) => {
	const done = await open(page, 'field')
	const find = page.getByRole('textbox', { name: 'Find' })
	expect((await box(find)).height).toBe(
		(await box(page.getByRole('button', { name: 'Next' }))).height,
	)
	done()
})

test('native attributes, class and style land on the root and the button', async ({
	page,
}) => {
	const done = await open(page, 'native-props')
	const root = page.getByTestId('native')
	await expect(root).toHaveAttribute('role', 'toolbar')
	await expect(root).toHaveAttribute('id', 'native-toolbar')
	await expect(root).toHaveClass(/app-toolbar/)
	expect(await css(root, 'min-width')).toBe('200px')
	const button = page.getByTestId('native-button')
	await expect(button).toHaveAttribute('data-slot', 'toolbar-button')
	await expect(button).toHaveAttribute('id', 'native-button')
	await expect(button).toHaveClass(/app-button/)
	expect(await css(button, 'min-width')).toBe('120px')
	done()
})

test('composed from the layers: the same roles, names, tab stop and arrows as the pre-bound toolbar', async ({
	page,
}) => {
	const done = await open(page, 'composed-from-the-layers')
	for (const name of ['Composed', 'Pre-bound']) {
		const bar = page.getByRole('toolbar', { name })
		await expect(bar).toHaveAttribute('aria-orientation', 'horizontal')
		await expect(bar.getByRole('separator')).toHaveAttribute(
			'aria-orientation',
			'vertical',
		)
		const cut = bar.getByRole('button', { name: 'Cut' })
		await cut.focus()
		await page.keyboard.press('ArrowRight')
		await expect(bar.getByRole('button', { name: 'Copy' })).toBeFocused()
		await page.keyboard.press('ArrowRight')
		await expect(bar.getByRole('button', { name: 'Paste' })).toBeFocused()
		await expect(cut).toHaveAttribute('tabindex', '-1')
	}
	const [a, b] = await Promise.all(
		['Composed', 'Pre-bound'].map((name) =>
			box(
				page
					.getByRole('toolbar', { name })
					.getByRole('button', { name: 'Copy' }),
			),
		),
	)
	expect(a.width).toBe(b.width)
	expect(a.height).toBe(b.height)
	done()
})

test('an unmounted toolbar leaves nothing behind', async ({ page }) => {
	const done = await open(page, 'with-menu')
	await skipOnDevServer(page)
	await page.getByRole('button', { name: 'Share' }).click()
	await page.keyboard.press('Escape')
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot="toolbar"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[data-slot^="toolbar"]'))
		.toBe(0)
	done()
})

test('a menu trigger carries a trailing glyph, out of its name', async ({
	page,
}) => {
	const done = await open(page, 'with-menu')
	const share = page.getByRole('button', { name: 'Share', exact: true })
	const glyphs = share.locator('svg')
	await expect(glyphs).toHaveCount(2)
	const label = await box(share.getByText('Share', { exact: true }))
	const chevron = await box(glyphs.last())
	expect(chevron.x).toBeGreaterThan(label.x + label.width - 1)
	done()
})

test('in a stage narrower than its items the frame still holds them', async ({
	page,
}) => {
	const done = await open(page, 'basic')
	const bar = page.getByRole('toolbar', { name: 'Formatting' })
	await bar.evaluate((node) => {
		// A row, where `min-width: 0` would let the frame shrink.
		node.parentElement!.style.flexDirection = 'row'
		node.parentElement!.style.width = '80px'
	})
	const frame = await box(bar)
	const last = await box(bar.getByRole('button', { name: 'Insert link' }))
	expect(frame.x + frame.width).toBeGreaterThanOrEqual(last.x + last.width)
	done()
})
