import { expect, test, type Locator, type Page } from '@playwright/test'

import { motionTokens } from '../../src/motion/fluid/motion-tokens'
import { retunedModerate } from '../../stories/fluid/popover-motion-data'
import { detachedElements, skipOnDevServer } from './leaks'
import {
	startFrames,
	stopFrames,
	waitGone,
	waitSettled,
	type Frame,
} from './popup-frames'
import { collectErrors, openStory, switchStory } from './story'

// The Popover on UI SDK (docs/ui-sdk-migration/components/popover.md): what a user
// and assistive technology observe, against UI SDK's contract. Keyboard and
// focus scenarios as data are in tests/conformance/popover.contract.ts.

const content = '[data-slot="popover-content"]'

/** Waits until every panel's enter or exit has finished (no fixed sleep). */
const settle = (page: Page) => waitSettled(page, content)

/** Two animation frames: long enough for a dismissal to have started. */
const twoFrames = (page: Page) =>
	page.evaluate(
		() =>
			new Promise<void>((resolve) =>
				requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
			),
	)

test('a named, described dialog: focus in and back, Escape, outside press and Close', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--default')
	const trigger = page.getByRole('button', { name: 'Share' })
	await expect(trigger).toHaveAttribute('aria-expanded', 'false')
	await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
	await trigger.click()
	const dialog = page.getByRole('dialog', { name: 'Share this file' })
	await expect(dialog).toBeVisible()
	await expect(trigger).toHaveAttribute('aria-expanded', 'true')
	await expect(dialog).toHaveAccessibleDescription(
		'Anyone with the link can view it.',
	)
	const controls = await trigger.getAttribute('aria-controls')
	expect(controls).toBeTruthy()
	await expect(dialog).toHaveAttribute('id', controls!)
	await expect(dialog.getByRole('textbox', { name: 'Link' })).toBeFocused()
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
	await expect(trigger).toBeFocused()
	await expect(trigger).toHaveAttribute('aria-expanded', 'false')

	await trigger.click()
	await expect(dialog.getByRole('textbox', { name: 'Link' })).toBeFocused()
	await page.mouse.click(700, 600)
	await expect(dialog).toBeHidden()

	await trigger.click()
	await expect(dialog.getByRole('textbox', { name: 'Link' })).toBeFocused()
	await dialog.getByRole('button', { name: 'Cancel' }).click()
	await expect(dialog).toBeHidden()
	await expect(trigger).toBeFocused()
	expect(errors).toEqual([])
})

test('composed from the layers: the same roles, names, open state, focus, dismissal and scrollbar as the pre-bound popover', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--composed-from-the-layers')
	for (const name of ['Composed', 'Pre-bound']) {
		const trigger = page.getByRole('button', { name, exact: true })
		await expect(trigger).toHaveAttribute('aria-expanded', 'false')
		await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
		await trigger.focus()
		await page.keyboard.press('Enter')
		const dialog = page.getByRole('dialog', { name: `${name} share` })
		await expect(dialog).toBeVisible()
		await expect(trigger).toHaveAttribute('aria-expanded', 'true')
		await expect(dialog).toHaveAccessibleDescription(
			'Anyone with the link can view it.',
		)
		await expect(dialog).toHaveAttribute('data-presentation', 'popover')
		await expect(
			dialog.getByRole('region', { name: `${name} share` }),
		).toBeVisible()
		await expect(dialog.getByRole('textbox', { name: 'Link' })).toBeFocused()
		// The body's scrollbar: ScrollArea's track and thumb (stylex/scroll-area
		// on the composed one).
		const scrollbar = dialog.locator('[data-slot="scroll-area-scrollbar"]')
		await expect(
			scrollbar.locator('[data-slot="scroll-area-thumb"]'),
		).toHaveCount(1)
		expect(
			await scrollbar.evaluate((node) => getComputedStyle(node).width),
		).toBe('10px')
		await page.keyboard.press('Escape')
		await expect(dialog).toBeHidden()
		await expect(trigger).toBeFocused()
		await trigger.click()
		await expect(dialog).toBeVisible()
		await settle(page)
		await dialog.getByRole('button', { name: 'Cancel' }).click()
		await expect(dialog).toBeHidden()
		await expect(trigger).toHaveAttribute('aria-expanded', 'false')
		await expect(trigger).toBeFocused()
	}
	expect(errors).toEqual([])
})

test('the panel is the Fluid surface in the top layer, sized from the available space', async ({
	page,
}) => {
	await openStory(page, 'fluid-popover--default')
	await page.getByRole('button', { name: 'Share' }).click()
	const panel = page.locator(content)
	await expect(panel).toBeVisible()
	expect(
		await panel.evaluate((el) => ({
			top: el.matches(':popover-open'),
			radius: getComputedStyle(el).borderTopLeftRadius,
			shadow: getComputedStyle(el).boxShadow !== 'none',
			max: getComputedStyle(el).maxWidth,
		})),
	).toEqual({
		top: true,
		radius: expect.stringMatching(/px$/),
		shadow: true,
		max: expect.stringMatching(/320px|px$/),
	})
	// The title is the semibold ink line with no heading margin; the
	// description is muted.
	const look = await panel.evaluate((el) => {
		const title = getComputedStyle(
			el.querySelector('[data-slot="popover-title"]')!,
		)
		const description = getComputedStyle(
			el.querySelector('[data-slot="popover-description"]')!,
		)
		return {
			weight: title.fontVariationSettings,
			margin: title.marginBlockStart,
			size: title.fontSize === description.fontSize,
			muted: title.color !== description.color,
		}
	})
	expect(look).toEqual({
		weight: expect.stringContaining('550'),
		margin: '0px',
		size: true,
		muted: true,
	})
	// 6px below the trigger, its start edge on the trigger's (Default is
	// `align="start"`), once the enter's 4px slide has settled.
	await settle(page)
	const anchor = (await page
		.getByRole('button', { name: 'Share' })
		.boundingBox())!
	const box = (await panel.boundingBox())!
	expect(Math.round(box.y - (anchor.y + anchor.height))).toBe(6)
	expect(Math.round(box.x)).toBe(Math.round(anchor.x))
})

test('Top: opens above its trigger', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--top')
	const trigger = page.getByRole('button', { name: 'Share' })
	await trigger.click()
	const panel = page.locator(content)
	await expect(panel).toHaveAttribute('data-side', 'top')
	await settle(page)
	const box = (await panel.boundingBox())!
	const anchor = (await trigger.boundingBox())!
	expect(Math.round(anchor.y - (box.y + box.height))).toBe(6)
	expect(errors).toEqual([])
})

for (const side of ['top', 'right', 'bottom', 'left'] as const)
	for (const align of ['start', 'center', 'end'] as const)
		test(`Placement ${side}/${align}: lands on that side and alignment`, async ({
			page,
		}) => {
			await openStory(page, 'fluid-popover--placement', {}, { side, align })
			const trigger = page.getByRole('button', { name: 'Delivery' })
			await trigger.click()
			const panel = page.locator(content)
			await expect(panel).toHaveAttribute('data-side', side)
			await expect(panel).toHaveAttribute('data-align', align)
			await settle(page)
			const p = (await panel.boundingBox())!
			const a = (await trigger.boundingBox())!
			const near = (x: number, y: number) => Math.abs(x - y) <= 1
			if (side === 'bottom') expect(near(p.y, a.y + a.height + 6)).toBe(true)
			if (side === 'top') expect(near(p.y + p.height, a.y - 6)).toBe(true)
			if (side === 'right') expect(near(p.x, a.x + a.width + 6)).toBe(true)
			if (side === 'left') expect(near(p.x + p.width, a.x - 6)).toBe(true)
			const vertical = side === 'top' || side === 'bottom'
			const [ps, pe, as, ae] = vertical
				? [p.x, p.x + p.width, a.x, a.x + a.width]
				: [p.y, p.y + p.height, a.y, a.y + a.height]
			if (align === 'start') expect(near(ps, as)).toBe(true)
			if (align === 'end') expect(near(pe, ae)).toBe(true)
			if (align === 'center')
				expect(near((ps + pe) / 2, (as + ae) / 2)).toBe(true)
			// The origin crosses the gap to the trigger edge, keeping the
			// panel's alignment on the other axis.
			const [ox, oy] = await panel.evaluate((el) =>
				getComputedStyle(el).transformOrigin.split(' ').map(Number.parseFloat),
			)
			const length = vertical ? p.width : p.height
			const along = { start: 0, center: length / 2, end: length }[align]
			const facing = {
				bottom: a.y + a.height - p.y,
				top: a.y - p.y,
				right: a.x + a.width - p.x,
				left: a.x - p.x,
			}[side]
			expect(near(vertical ? oy! : ox!, facing)).toBe(true)
			expect(near(vertical ? ox! : oy!, along)).toBe(true)
		})

test('Placement: with no room below, it flips above and unfolds from there', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1000, height: 320 })
	await openStory(
		page,
		'fluid-popover--placement',
		{},
		{
			side: 'bottom',
			align: 'center',
		},
	)
	const trigger = page.getByRole('button', { name: 'Delivery' })
	await trigger.click()
	const panel = page.locator(content)
	await expect(panel).toHaveAttribute('data-side', 'top')
	await settle(page)
	const p = (await panel.boundingBox())!
	const a = (await trigger.boundingBox())!
	expect(Math.round(a.y - (p.y + p.height))).toBe(6)
	const oy = await panel.evaluate((el) =>
		Number.parseFloat(getComputedStyle(el).transformOrigin.split(' ')[1]!),
	)
	expect(Math.abs(p.y + oy - a.y)).toBeLessThanOrEqual(1)
})

test('Tall: the body scrolls inside the panel and the frame stays put', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--tall')
	await page.getByRole('button', { name: 'Share' }).click()
	const panel = page.locator(content)
	await expect(panel).toBeVisible()
	await settle(page)
	const frame = (await panel.boundingBox())!
	expect(frame.y + frame.height).toBeLessThanOrEqual(
		page.viewportSize()!.height,
	)
	const scroller = panel.locator('[data-slot="scroll-area-viewport"]')
	// The scroller fills the panel, so its inset focus ring follows the corners.
	await expect(scroller).toHaveCSS(
		'border-radius',
		await panel.evaluate((el) => getComputedStyle(el).borderRadius),
	)
	const sizes = await scroller.evaluate((e: HTMLElement) => ({
		scroll: e.scrollHeight,
		client: e.clientHeight,
	}))
	expect(sizes.scroll).toBeGreaterThan(sizes.client)
	await scroller.evaluate((e: HTMLElement) => e.scrollBy(0, 400))
	await expect
		.poll(() => scroller.evaluate((e: HTMLElement) => e.scrollTop))
		.toBeGreaterThan(0)
	expect(Math.abs((await panel.boundingBox())!.y - frame.y)).toBeLessThan(2)
	expect(errors).toEqual([])
})

test('Open: rendered open, focus left where it is', async ({ page }) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--open')
	const dialog = page.getByRole('dialog', { name: 'Share this file' })
	await expect(dialog).toBeVisible()
	await expect(page.getByRole('button', { name: 'Share' })).toHaveAttribute(
		'aria-expanded',
		'true',
	)
	expect(
		await page.evaluate(() => document.activeElement === document.body),
	).toBe(true)
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
	expect(errors).toEqual([])
})

test('NoDismiss: Escape and outside press are refused and reported; Done closes', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--no-dismiss')
	const dialog = page.getByRole('dialog', { name: 'Edit label' })
	await page.getByRole('button', { name: 'Edit label' }).click()
	await expect(dialog).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(page.locator('[data-readout="attempt"]')).toHaveText(
		'escape-key',
	)
	await page.mouse.click(700, 600)
	await expect(page.locator('[data-readout="attempt"]')).toHaveText(
		'outside-press',
	)
	await twoFrames(page)
	await settle(page)
	await expect(dialog).toBeVisible()
	await expect(dialog).not.toHaveAttribute('data-ending-style')
	await dialog.getByRole('button', { name: 'Done' }).click()
	await expect(dialog).toBeHidden()
	expect(errors).toEqual([])
})

test('Controlled: onOpenChange(open, details) reports the reason; open set from outside opens and closes it', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--controlled')
	const dialog = page.getByRole('dialog', { name: 'Set a status' })
	const state = page.locator('[data-readout="state"]')
	const log = page.locator('[data-readout="log"]')
	await page.getByRole('button', { name: 'Set status' }).click()
	await expect(dialog).toBeVisible()
	await expect(log).toHaveText('open:trigger-press')
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
	await expect(log).toHaveText('close:escape-key')
	await expect(state).toHaveText('closed')
	// From outside: no onOpenChange fires for a prop change.
	await page.getByTestId('toggle-open').click()
	await expect(dialog).toBeVisible()
	await expect(state).toHaveText('open')
	await expect(log).toHaveText('close:escape-key')
	await dialog.getByRole('button', { name: 'Save' }).click()
	await expect(dialog).toBeHidden()
	await expect(log).toHaveText('close:close-press')
	expect(errors).toEqual([])
})

test('Controller: triggers outside the root carry payloads; open() resolves with the closing reason', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--controller')
	const ines = page.getByRole('button', { name: 'Edit Inès Moreau' })
	const kofi = page.getByRole('button', { name: 'Edit Kofi Mensah' })
	await ines.click()
	const dialog = page.getByRole('dialog')
	await expect(dialog).toHaveAccessibleName('Inès Moreau')
	await expect(ines).toHaveAttribute('aria-expanded', 'true')
	await expect(kofi).toHaveAttribute('aria-expanded', 'false')
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
	await expect(ines).toBeFocused()
	await page.getByRole('button', { name: 'Open from outside' }).click()
	await expect(dialog).toHaveAccessibleName('Kofi Mensah')
	await expect(dialog).toContainText('Role: Viewer')
	await page.keyboard.press('Escape')
	await expect(page.locator('[data-readout="result"]')).toHaveText('escape-key')
	expect(errors).toEqual([])
})

test('Modal true: Tab stays inside and the page is inert; closing restores it', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--modal', {}, { modal: 'true' })
	const trigger = page.getByRole('button', { name: 'Add comment' })
	await trigger.click()
	const dialog = page.getByRole('dialog', { name: 'Add a comment' })
	await expect(dialog).toHaveAttribute('aria-modal', 'true')
	await expect(dialog.getByRole('textbox', { name: 'Comment' })).toBeFocused()
	for (let i = 0; i < 4; i++) {
		await page.keyboard.press('Tab')
		expect(
			await dialog.evaluate((el) => el.contains(document.activeElement)),
		).toBe(true)
	}
	expect(
		await page
			.getByRole('button', { name: 'After' })
			.evaluate(
				(el) => el.closest('[inert]') !== null || (el as HTMLElement).inert,
			),
	).toBe(true)
	await page.keyboard.press('Escape')
	await expect(dialog).toBeHidden()
	await expect(trigger).toBeFocused()
	await expect
		.poll(() =>
			page.evaluate(() => document.querySelectorAll('[inert]').length),
		)
		.toBe(0)
	expect(errors).toEqual([])
})

test('Modal trap-focus: Tab wraps inside, the page stays usable', async ({
	page,
}) => {
	await openStory(page, 'fluid-popover--modal', {}, { modal: 'trap-focus' })
	await page.getByRole('button', { name: 'Add comment' }).click()
	const dialog = page.getByRole('dialog', { name: 'Add a comment' })
	// The page stays usable, so the dialog is not announced as modal.
	await expect(dialog).not.toHaveAttribute('aria-modal')
	await expect(dialog.getByRole('textbox')).toBeFocused()
	for (let i = 0; i < 4; i++) {
		await page.keyboard.press('Tab')
		expect(
			await dialog.evaluate((el) => el.contains(document.activeElement)),
		).toBe(true)
	}
	expect(
		await page.evaluate(() => document.querySelectorAll('[inert]').length),
	).toBe(0)
})

test('Non-modal: Tab past the last control leaves and closes it', async ({
	page,
}) => {
	await openStory(page, 'fluid-popover--modal', {}, { modal: 'false' })
	await page.getByRole('button', { name: 'Add comment' }).click()
	const dialog = page.getByRole('dialog', { name: 'Add a comment' })
	await expect(dialog).not.toHaveAttribute('aria-modal')
	await expect(dialog.getByRole('textbox')).toBeFocused()
	await page.keyboard.press('Tab')
	await page.keyboard.press('Tab')
	await page.keyboard.press('Tab')
	await expect(dialog).toBeHidden()
	await expect(page.getByRole('button', { name: 'After' })).toBeFocused()
})

test('InScrollContainer: the panel follows its trigger as the region scrolls', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--in-scroll-container')
	const scroller = page.getByTestId('scroller')
	await scroller.evaluate((el) => el.scrollBy(0, 60))
	const trigger = page.getByRole('button', { name: 'Details' })
	await trigger.click()
	const panel = page.locator(content)
	await expect(panel).toBeVisible()
	await settle(page)
	const gap = async () => {
		const p = (await panel.boundingBox())!
		const a = (await trigger.boundingBox())!
		return Math.round(p.y - (a.y + a.height))
	}
	expect(await gap()).toBe(6)
	await scroller.evaluate((el) => el.scrollBy(0, 40))
	await expect.poll(gap).toBe(6)
	// Rendered in place inside the region, it does not take its text styles.
	expect(
		await panel.evaluate((el) => {
			const style = getComputedStyle(el)
			return [style.textAlign, style.textTransform, style.whiteSpace]
		}),
	).toEqual(['start', 'none', 'normal'])
	expect(errors).toEqual([])
})

test('Nested: Escape closes only the inner popover; an outside press closes both', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--nested')
	await page.getByRole('button', { name: 'Settings' }).click()
	const outer = page.getByRole('dialog', { name: 'Settings' })
	await expect(outer).toBeVisible()
	const advanced = outer.getByRole('button', { name: 'Advanced' })
	await advanced.click()
	const inner = page.getByRole('dialog', { name: 'Advanced' })
	await expect(inner).toBeVisible()
	await expect(inner.getByRole('button', { name: 'Got it' })).toBeFocused()
	await page.keyboard.press('Escape')
	await expect(inner).toBeHidden()
	await expect(outer).toBeVisible()
	await expect(advanced).toBeFocused()
	await advanced.click()
	await expect(inner).toBeVisible()
	await settle(page)
	await page.mouse.click(900, 700)
	await expect(inner).toBeHidden()
	await expect(outer).toBeHidden()
	expect(errors).toEqual([])
})

test('Native: attributes reach the hosts, Glaze styles stay, and a preventDefault() handler stops Escape', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--native')
	const trigger = page.locator('#native-trigger')
	await expect(trigger).toHaveAttribute('data-probe', 'trigger')
	await expect(trigger).toHaveAccessibleDescription(
		'Opens a panel with forwarded attributes.',
	)
	await trigger.click()
	const panel = page.locator('#native-content')
	await expect(panel).toHaveAttribute('data-probe', 'content')
	await expect(panel).toHaveAttribute('data-slot', 'popover-content')
	await expect(panel).toHaveAttribute('role', 'dialog')
	// An explicit label takes precedence over the title.
	await expect(panel).not.toHaveAttribute('aria-labelledby')
	await expect(panel).toHaveAttribute('aria-label', 'Native panel')
	await expect(panel).toHaveAccessibleName('Native panel')
	await expect(panel).toHaveClass(/native-class/)
	expect(await panel.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe(
		'none',
	)
	expect(
		await panel.evaluate((el) =>
			getComputedStyle(el).getPropertyValue('--native-probe').trim(),
		),
	).toBe('7')
	await expect(panel.locator('[data-probe="title"]')).toHaveText('Forwarded')
	await expect(panel.locator('[data-probe="close"]')).toBeVisible()
	// The caller's handler runs first: it counts the key.
	await page.keyboard.press('ArrowDown')
	await expect(panel).toContainText('Keys pressed here: 1')
	// Without preventDefault(), Escape closes as usual.
	await page.keyboard.press('Escape')
	await expect(panel).toBeHidden()
	// With it, the built-in dismissal does not run.
	await page.getByLabel('Keep open on Escape').check()
	await trigger.click()
	await expect(panel).toBeVisible()
	await page.keyboard.press('Escape')
	// A dismissal would have set the ending style in the key's own task.
	await twoFrames(page)
	expect(
		await panel.evaluate((el) => [
			el.hasAttribute('data-ending-style'),
			el.hasAttribute('data-open'),
		]),
	).toEqual([false, true])
	await panel.getByRole('button', { name: 'Close' }).click()
	await expect(panel).toBeHidden()
	expect(errors).toEqual([])
})

// Motion: CSS on data-starting-style / data-ending-style (src/styles/popup.stylex.ts).
// The frame-shape tests run at the 5× `tempo` (every tier slowed through the
// motion tokens, .storybook/motion-tempo.stylex.ts): a 1s enter and a 0.6s exit
// paint many frames at any refresh rate, so the assertions on intermediate
// values do not depend on how many frames a 120ms exit happens to get.

const slow = { tempo: '5' }

const finalHidden = (f: Frame, y: number) =>
	f.opacity <= 0.02 &&
	Math.abs(f.sy - 0.96) <= 0.003 &&
	Math.abs(f.y - y) <= 0.1

/** Frames in motion: neither the hidden nor the shown pose. */
const moving = (frames: Frame[]) =>
	frames.filter((f) => f.opacity > 0.02 && f.opacity < 0.98)

async function cycle(
	page: Page,
	story: string,
	globals: Record<string, string> = slow,
) {
	await openStory(page, story, globals)
	const trigger = page.getByRole('button', { name: 'Share' })
	// First use pays module and style costs.
	await trigger.click()
	await settle(page)
	await page.keyboard.press('Escape')
	await waitGone(page, content)
	await startFrames(page, content)
	await trigger.click()
	await settle(page)
	await page.keyboard.press('Escape')
	await waitGone(page, content)
	return (await stopFrames(page)).frames
}

test('motion: enters from the hidden pose on the spring and leaves to it on the exit tween, every frame painted', async ({
	page,
}) => {
	const frames = await cycle(page, 'fluid-popover--default')
	const shown = frames.filter((f) => f.present)
	const enter = shown.filter((f) => !f.ending)
	const exit = shown.filter((f) => f.ending)
	// The first painted frame is the starting style: invisible, 4px up, 0.96.
	expect(enter[0]!.starting).toBe(true)
	expect(finalHidden(enter[0]!, -4)).toBe(true)
	// Opacity only rises, through intermediate poses, then settles shown.
	for (let i = 1; i < enter.length; i++)
		expect(enter[i]!.opacity).toBeGreaterThanOrEqual(enter[i - 1]!.opacity)
	const midEnter = enter.find((f) => f.opacity > 0.3 && f.opacity < 0.7)
	expect(midEnter).toBeDefined()
	expect(midEnter!.y).toBeLessThan(0)
	expect(midEnter!.y).toBeGreaterThan(-4)
	expect(midEnter!.sy).toBeGreaterThan(0.96)
	expect(midEnter!.sy).toBeLessThan(1)
	expect(enter.at(-1)).toMatchObject({ opacity: 1, y: 0, sy: 1 })
	// The panel stays mounted until the exit's last frame, which is painted,
	// and the exit passes through intermediate poses on the way.
	expect(moving(exit).length).toBeGreaterThanOrEqual(4)
	const midExit = exit.find((f) => f.opacity > 0.3 && f.opacity < 0.7)
	expect(midExit).toBeDefined()
	expect(midExit!.y).toBeLessThan(0)
	expect(midExit!.y).toBeGreaterThan(-4)
	expect(finalHidden(exit.at(-1)!, -4)).toBe(true)
	for (let i = 1; i < exit.length; i++)
		expect(exit[i]!.opacity).toBeLessThanOrEqual(exit[i - 1]!.opacity)
	expect(frames.at(-1)!.present).toBe(false)
})

test('motion: at 1× the exit lasts its token time before the panel leaves', async ({
	page,
}) => {
	// The stock tempo: the exit is not cut. Measured in time, not frames: the
	// panel leaves no earlier than its computed exit duration after the ending
	// style appears, and at least one frame between is in motion.
	const frames = await cycle(page, 'fluid-popover--default', {})
	const exit = frames.filter((f) => f.present && f.ending)
	const gone = frames.find((f) => !f.present && f.t > exit[0]!.t)!
	expect(gone).toBeDefined()
	const exitMs = Number(motionTokens(defaultTiers).moderateExit) * 1000
	expect(gone.t - exit[0]!.t).toBeGreaterThanOrEqual(exitMs * 0.9)
	expect(moving(exit).length).toBeGreaterThanOrEqual(1)
	expect(finalHidden(exit.at(-1)!, -4)).toBe(true)
})

test('motion: above its trigger it travels the other way', async ({ page }) => {
	const frames = await cycle(page, 'fluid-popover--top')
	const shown = frames.filter((f) => f.present)
	expect(shown[0]!.y).toBe(4)
	const mid = shown.find((f) => !f.ending && f.opacity > 0.3 && f.opacity < 0.7)
	expect(mid!.y).toBeGreaterThan(0)
	expect(mid!.y).toBeLessThan(4)
	expect(finalHidden(shown.filter((f) => f.ending).at(-1)!, 4)).toBe(true)
})

test('motion: reduced motion fades without the slide and the scale', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	const frames = await cycle(page, 'fluid-popover--default')
	const shown = frames.filter((f) => f.present)
	expect(shown.every((f) => f.y === 0 && f.sy === 1)).toBe(true)
	expect(shown[0]!.opacity).toBe(0)
	expect(moving(shown.filter((f) => !f.ending)).length).toBeGreaterThan(0)
	expect(moving(shown.filter((f) => f.ending)).length).toBeGreaterThan(0)
	expect(shown.filter((f) => f.ending).at(-1)!.opacity).toBeLessThanOrEqual(
		0.02,
	)
})

// The motion token contract: the CSS enter reads the tier's generated spring
// from the `motion` group, so a theme built by the same entry retunes it.

const defaultTiers = {
	fast: { duration: 0.08, bounce: 0, exit: { duration: 0.06 } },
	moderate: { duration: 0.16, bounce: 0, exit: { duration: 0.12 } },
	slow: { duration: 0.24, bounce: 0.12, exit: { duration: 0.16 } },
}

/** The output values of a `linear()` easing, computed or authored. */
const stops = (easing: string) =>
	[...easing.replace(/^.*?linear\(/, '').matchAll(/(-?[\d.]+)(?:\s+[\d.]+%)*/g)]
		.map((m) => Number(m[1]))
		.filter((n) => Number.isFinite(n))

async function transition(page: Page) {
	return page.locator(content).evaluate((el) => {
		const style = getComputedStyle(el)
		return {
			duration: style.transitionDuration,
			easing: style.transitionTimingFunction.split(', linear')[0]!,
		}
	})
}

const seconds = (ms: string) => `${Number.parseFloat(ms) / 1000}s`

for (const [name, story, globals, tiers] of [
	[
		'motionTheme() on a region',
		'fluid-popover--retuned-motion',
		{},
		{ ...defaultTiers, moderate: retunedModerate },
	],
	[
		'the generated createTheme (5× tempo)',
		'fluid-popover--default',
		slow,
		Object.fromEntries(
			Object.entries(defaultTiers).map(([k, t]) => [
				k,
				{
					duration: t.duration * 5,
					bounce: t.bounce,
					exit: { duration: t.exit.duration * 5 },
				},
			]),
		) as typeof defaultTiers,
	],
] as const)
	test(`motion tokens: a theme from ${name} retunes the enter and the exit`, async ({
		page,
	}) => {
		const errors = collectErrors(page)
		const expected = motionTokens(tiers)
		const stock = motionTokens(defaultTiers)
		expect(expected.moderateSpringDuration).not.toBe(
			stock.moderateSpringDuration,
		)
		await openStory(page, story, globals)
		await page.getByRole('button', { name: /Retuned|Share/ }).click()
		await settle(page)
		const enter = await transition(page)
		expect(enter.duration).toBe(seconds(expected.moderateSpringDuration))
		const got = stops(enter.easing)
		const want = stops(expected.moderateSpringEasing)
		expect(got.length).toBe(want.length)
		got.forEach((value, i) => expect(value).toBeCloseTo(want[i]!, 3))
		await page.keyboard.press('Escape')
		await expect(page.locator(content)).toHaveAttribute('data-ending-style')
		const exit = await transition(page)
		expect(exit.duration).toBe(`${Number(expected.moderateExit)}s`)
		await waitGone(page, content)
		expect(errors).toEqual([])
	})

// Dynamic recipes and presentations.

test('DynamicStyles: a dynamic recipe on styles and contentStyles reaches the element, beside a style function of state', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--dynamic-styles', {}, {
		width: 420,
		inset: 20,
	} as never)
	const panel = page.locator(content)
	await expect(panel).toBeVisible()
	await settle(page)
	expect(Math.round((await panel.boundingBox())!.width)).toBe(420)
	const look = await panel.evaluate((el) => {
		const body = el.querySelector('[data-slot="popover-title"]')!.parentElement!
		return {
			maxWidth: getComputedStyle(el).maxWidth,
			inset: getComputedStyle(body).paddingLeft,
			probe: getComputedStyle(el).getPropertyValue('--probe-open').trim(),
			glaze: getComputedStyle(el).boxShadow !== 'none',
		}
	})
	expect(look).toEqual({
		maxWidth: '420px',
		inset: '20px',
		probe: '1',
		glaze: true,
	})
	expect(errors).toEqual([])
})

/** The visible viewport the sheet spans: UI SDK's fixed sheet viewport. */
const sheetViewport = (dialog: Locator) =>
	dialog.evaluate((el) => ({
		width: el.parentElement!.clientWidth,
		height: window.innerHeight,
	}))

test('Presentation sheet: a full-width sheet on the bottom edge that UI SDK moves', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(
		page,
		'fluid-popover--presentation',
		{},
		{
			presentation: 'sheet',
		},
	)
	const trigger = page.getByRole('button', { name: 'Add reminder' })
	await startFrames(page, content)
	await trigger.click()
	const dialog = page.getByRole('dialog', { name: 'New reminder' })
	await expect(dialog).toBeVisible()
	await expect(dialog).toHaveAttribute('data-presentation', 'sheet')
	await expect(dialog).toHaveAttribute('aria-modal', 'true')
	await settle(page)
	const viewport = await sheetViewport(dialog)
	await expect
		.poll(async () => {
			const box = (await dialog.boundingBox())!
			return Math.round(box.y + box.height)
		})
		.toBe(viewport.height)
	const box = (await dialog.boundingBox())!
	expect(Math.round(box.x)).toBe(0)
	expect(Math.round(box.width)).toBe(viewport.width)
	const look = await dialog.evaluate((el) => {
		const style = getComputedStyle(el)
		return {
			top: style.borderTopLeftRadius !== '0px',
			bottom: style.borderBottomLeftRadius,
			maxHeight: Number.parseFloat(style.maxHeight),
			shadow: style.boxShadow !== 'none',
		}
	})
	expect(look).toMatchObject({ top: true, bottom: '0px', shadow: true })
	expect(look.maxHeight).toBeCloseTo(viewport.height * 0.85, 0)
	// No floating pose: UI SDK moves the sheet (translate); Glaze adds no fade,
	// slide or scale to it.
	const frames = (await stopFrames(page)).frames.filter((f) => f.present)
	expect(frames.length).toBeGreaterThan(0)
	expect(frames.every((f) => f.opacity === 1 && f.y === 0 && f.sy === 1)).toBe(
		true,
	)
	await dialog.getByRole('button', { name: 'Cancel' }).click()
	await expect(dialog).toBeHidden()
	await expect(trigger).toBeFocused()
	expect(errors).toEqual([])
})

for (const presentation of ['popover', 'auto'] as const)
	test(`Presentation ${presentation} with a mouse: the floating panel`, async ({
		page,
	}) => {
		await openStory(page, 'fluid-popover--presentation', {}, { presentation })
		await page.getByRole('button', { name: 'Add reminder' }).click()
		const panel = page.locator(content)
		await expect(panel).toHaveAttribute('data-presentation', 'popover')
		await settle(page)
		expect(
			await panel.evaluate((el) => ({
				top: el.matches(':popover-open'),
				max: getComputedStyle(el).maxWidth,
			})),
		).toEqual({ top: true, max: '320px' })
		expect((await panel.boundingBox())!.width).toBeLessThanOrEqual(320)
	})

test.describe('on a small touch screen', () => {
	test.use({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		isMobile: true,
	})

	test('Presentation auto: a sheet across the bottom of the screen', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(
			page,
			'fluid-popover--presentation',
			{},
			{
				presentation: 'auto',
			},
		)
		await page.getByRole('button', { name: 'Add reminder' }).tap()
		const dialog = page.getByRole('dialog', { name: 'New reminder' })
		await expect(dialog).toHaveAttribute('data-presentation', 'sheet')
		await settle(page)
		const viewport = await sheetViewport(dialog)
		await expect
			.poll(async () => {
				const box = (await dialog.boundingBox())!
				return Math.round(box.y + box.height)
			})
			.toBe(viewport.height)
		const box = (await dialog.boundingBox())!
		expect(Math.round(box.width)).toBe(viewport.width)
		await dialog.getByRole('button', { name: 'Cancel' }).tap()
		await expect(dialog).toBeHidden()
		expect(errors).toEqual([])
	})
})

test('Hover: a resting pointer opens it with the enter motion, focus stays; leaving closes it with the exit', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--hover', slow)
	const trigger = page.getByRole('button', { name: '@kofi' })
	await startFrames(page, content)
	await trigger.hover()
	const dialog = page.getByRole('dialog', { name: 'Kofi Mensah' })
	await expect(dialog).toBeVisible()
	await expect(dialog).toHaveAttribute('data-presentation', 'popover')
	await settle(page)
	expect(
		await page.evaluate(() => document.activeElement === document.body),
	).toBe(true)
	// Into the panel: it stays open.
	await dialog.getByRole('button', { name: 'Follow' }).hover()
	await settle(page)
	await expect(dialog).not.toHaveAttribute('data-ending-style')
	await page.mouse.move(900, 700)
	await waitGone(page, content)
	const frames = (await stopFrames(page)).frames.filter((f) => f.present)
	const enter = frames.filter((f) => !f.ending)
	const exit = frames.filter((f) => f.ending)
	expect(finalHidden(enter[0]!, -4)).toBe(true)
	expect(moving(enter).length).toBeGreaterThanOrEqual(4)
	expect(moving(exit).length).toBeGreaterThanOrEqual(4)
	expect(finalHidden(exit.at(-1)!, -4)).toBe(true)
	expect(errors).toEqual([])
})

test('KeepMounted: the closed panel stays in the page, hidden, and still enters and leaves on the motion', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, 'fluid-popover--keep-mounted', slow)
	const panel = page.locator(content)
	await expect(panel).toBeAttached()
	await expect(panel).toBeHidden()
	const trigger = page.getByRole('button', { name: 'Notes' })
	for (let round = 0; round < 2; round++) {
		await startFrames(page, content)
		await trigger.click()
		await expect(panel).toBeVisible()
		await settle(page)
		await page.keyboard.press('Escape')
		await expect(panel).toHaveAttribute('data-closed')
		await settle(page)
		await expect(panel).toBeAttached()
		await expect(panel).toBeHidden()
		await expect(trigger).toBeFocused()
		const frames = (await stopFrames(page)).frames.filter((f) => f.present)
		const enter = frames.filter((f) => !f.ending)
		const exit = frames.filter((f) => f.ending)
		expect(enter[0]!.opacity).toBeLessThanOrEqual(0.02)
		expect(moving(enter).length).toBeGreaterThanOrEqual(4)
		expect(enter.at(-1)).toMatchObject({ opacity: 1, y: 0, sy: 1 })
		expect(moving(exit).length).toBeGreaterThanOrEqual(4)
		expect(finalHidden(exit.at(-1)!, -4)).toBe(true)
	}
	expect(errors).toEqual([])
})

// Leak check (tests/storybook/leaks.ts): open and close three times, unmount
// the story in place, force a GC, count popover parts still alive but detached.
// Production builds only: the dev server keeps unmounted DOM alive (Solid's dev
// attribution, docs/ui-sdk-migration/components/popover.md "Leak check").
test('leak: a popover opened, closed and unmounted leaves no detached parts', async ({
	page,
}) => {
	await openStory(page, 'fluid-popover--default')
	await skipOnDevServer(page)
	for (let i = 0; i < 3; i++) {
		await page.getByRole('button', { name: 'Share' }).click()
		await page.waitForFunction(
			(selector) =>
				!!document.querySelector(selector)?.hasAttribute('data-open'),
			content,
		)
		await page.keyboard.press('Escape')
		await waitGone(page, content)
	}
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot^="popover"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[data-slot^="popover"]'), {
			intervals: [100, 250, 500, 1000],
		})
		.toBe(0)
})

test('the leak check sees a panel something still holds', async ({ page }) => {
	await openStory(page, 'fluid-popover--open')
	await skipOnDevServer(page)
	await page.evaluate(() => {
		;(globalThis as { held?: Element | null }).held = document.querySelector(
			'[data-slot="popover-content"]',
		)
	})
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot^="popover"]'),
	)
	expect(await detachedElements(page, '[data-slot="popover-content"]')).toBe(1)
})
