import { expect, test, type Page } from '@playwright/test'

import { detachedElements, skipOnDevServer } from './leaks'
import { startFrames, stopFrames, waitGone, waitSettled } from './popup-frames'
import { collectErrors, openStory, switchStory } from './story'

// The Menubar on UI SDK (docs/ui-sdk-migration/components/menubar.md): what a
// user and assistive technology observe. Keyboard scenarios as data are in
// tests/conformance/menubar.contract.ts; the popups and rows are Menu's
// (tests/storybook/menu.spec.ts).

const content = '[data-slot="menu-content"]'

async function open(page: Page, id: string, globals = {}) {
	const errors = collectErrors(page)
	await openStory(page, `fluid-menubar--${id}`, globals)
	return () => expect(errors).toEqual([])
}

const trigger = (page: Page, name: string) =>
	page.getByRole('menuitem', { name, exact: true })

const background = (page: Page, name: string) =>
	trigger(page, name).evaluate((node) => getComputedStyle(node).backgroundColor)

test('Basic: one tab stop, arrows between triggers, Down opens, a pick reports and focus returns', async ({
	page,
}) => {
	const clean = await open(page, 'basic')
	const bar = page.getByRole('menubar', { name: 'Application' })
	await expect(bar).toHaveAttribute('aria-orientation', 'horizontal')
	await page.keyboard.press('Tab')
	const file = trigger(page, 'File')
	await expect(file).toBeFocused()
	await expect(file).toHaveAttribute('aria-haspopup', 'menu')
	await page.keyboard.press('ArrowRight')
	const edit = trigger(page, 'Edit')
	await expect(edit).toBeFocused()
	await page.keyboard.press('ArrowDown')
	await expect(page.getByRole('menu')).toBeVisible()
	await expect(trigger(page, 'Undo')).toBeFocused()
	await expect(trigger(page, 'Undo')).toHaveAttribute('aria-disabled', 'true')
	await page.keyboard.press('ArrowDown')
	await page.keyboard.press('Enter')
	await expect(page.locator('[data-readout="picked"]')).toHaveText('redo')
	await expect(page.getByRole('menu')).toHaveCount(0)
	await expect(edit).toBeFocused()
	clean()
})

test('the open menu lights its trigger; pointing at another trigger switches menus', async ({
	page,
}) => {
	await open(page, 'basic')
	const rest = await background(page, 'Edit')
	await trigger(page, 'File').click()
	await expect(trigger(page, 'File')).toHaveAttribute('data-open', '')
	await expect.poll(() => background(page, 'File')).not.toBe(rest)
	await trigger(page, 'View').hover()
	await expect(trigger(page, 'View')).toHaveAttribute('data-open', '')
	await expect(
		page.getByRole('menuitemcheckbox', { name: 'Show Ruler' }),
	).toBeVisible()
	await expect(trigger(page, 'File')).not.toHaveAttribute('data-open', '')
	await page.getByRole('menuitemcheckbox', { name: 'Show Ruler' }).click()
	await expect(page.locator('[data-readout="picked"]')).toHaveText('ruler on')
})

test('Basic: Right on a row moves to the next menu; a submenu opens toward its side', async ({
	page,
}) => {
	await open(page, 'basic')
	await trigger(page, 'File').focus()
	await page.keyboard.press('Enter')
	await expect(trigger(page, 'New Document')).toBeFocused()
	// The rows draw the shortcut keycaps (Menu's rows).
	await expect(
		trigger(page, 'New Document').locator('[data-slot="menu-shortcut"] kbd'),
	).toHaveCount(2)
	await page.keyboard.press('ArrowDown')
	await page.keyboard.press('ArrowDown')
	await expect(trigger(page, 'Open Recent')).toBeFocused()
	await page.keyboard.press('ArrowRight')
	await expect(trigger(page, 'Q3 roadmap')).toBeFocused()
	await page.keyboard.press('ArrowLeft')
	await expect(trigger(page, 'Open Recent')).toBeFocused()
	await page.keyboard.press('ArrowUp')
	await page.keyboard.press('ArrowRight')
	await expect(trigger(page, 'Edit')).toHaveAttribute('data-open', '')
})

test('Vertical: Up and Down between triggers; the arrow toward the popup opens it beside', async ({
	page,
}) => {
	await open(page, 'vertical')
	const bar = page.getByRole('menubar', { name: 'Mailboxes' })
	await expect(bar).toHaveAttribute('aria-orientation', 'vertical')
	const inbox = trigger(page, 'Inbox')
	const drafts = trigger(page, 'Drafts')
	const a = (await inbox.boundingBox())!
	const b = (await drafts.boundingBox())!
	expect(b.y).toBeGreaterThan(a.y)
	expect(Math.abs(b.x - a.x)).toBeLessThan(1)
	await inbox.focus()
	await page.keyboard.press('ArrowDown')
	await expect(drafts).toBeFocused()
	await page.keyboard.press('ArrowRight')
	await expect(trigger(page, 'Open Drafts')).toBeFocused()
	await expect(page.locator(content)).toHaveAttribute('data-side', 'right')
	await page.keyboard.press('Enter')
	await expect(page.locator('[data-readout="picked"]')).toHaveText(
		'open Drafts',
	)
})

test('Disabled: a disabled trigger is reachable and dimmed but opens nothing; a disabled bar keeps one tab stop', async ({
	page,
}) => {
	await open(page, 'disabled')
	const share = page
		.getByRole('menubar', { name: 'Document' })
		.getByRole('menuitem', { name: 'Share' })
	await expect(share).toHaveAttribute('aria-disabled', 'true')
	expect(
		Number(await share.evaluate((node) => getComputedStyle(node).opacity)),
	).toBe(0.5)
	await share.click({ force: true })
	await expect(page.getByRole('menu')).toHaveCount(0)
	await page
		.getByRole('menubar', { name: 'Document' })
		.getByRole('menuitem', { name: 'File' })
		.focus()
	await page.keyboard.press('ArrowRight')
	await expect(share).toBeFocused()

	const locked = page.getByRole('menubar', { name: 'Locked' })
	for (const name of ['Format', 'Insert'])
		await expect(locked.getByRole('menuitem', { name })).toHaveAttribute(
			'aria-disabled',
			'true',
		)
	await locked.getByRole('menuitem', { name: 'Format' }).focus()
	await page.keyboard.press('Enter')
	await expect(page.getByRole('menu')).toHaveCount(0)
})

test('FromData: items render as Glaze rows; a shortcut runs while the menu is closed', async ({
	page,
}) => {
	await open(page, 'from-data')
	await trigger(page, 'File').click()
	await expect(trigger(page, 'Open…')).toBeVisible()
	await expect(page.getByRole('separator')).toHaveCount(1)
	await page.keyboard.press('Escape')
	await expect(page.getByRole('menu')).toHaveCount(0)
	await page.keyboard.press('ControlOrMeta+Alt+KeyN')
	await expect(page.locator('[data-readout="picked"]')).toHaveText('new')
	await trigger(page, 'Edit').click()
	await trigger(page, 'Redo').click()
	await expect(page.locator('[data-readout="picked"]')).toHaveText('Redo')
})

test('Long: the menu is bounded by the room below the bar and scrolls', async ({
	page,
}) => {
	await page.setViewportSize({ width: 800, height: 420 })
	await open(page, 'long')
	await trigger(page, 'Fonts').click()
	await waitSettled(page, content)
	const menu = page.locator(content)
	const bottom = await menu.evaluate(
		(node) => node.getBoundingClientRect().bottom,
	)
	expect(bottom).toBeLessThanOrEqual(420)
	const viewport = menu.locator('[data-slot="scroll-area-viewport"]')
	const overflow = await viewport.evaluate(
		(node) => node.scrollHeight > node.clientHeight + 1,
	)
	expect(overflow).toBe(true)
	await page.keyboard.press('End')
	await expect(trigger(page, 'Font 40')).toBeFocused()
	await expect(trigger(page, 'Font 40')).toBeInViewport()
})

test('motion: a menu leaves on the exit tween, through painted frames, before it unmounts', async ({
	page,
}) => {
	await open(page, 'basic', { tempo: '5' })
	await trigger(page, 'File').click()
	await waitSettled(page, content)
	await startFrames(page, content)
	await page.keyboard.press('Escape')
	await waitGone(page, content)
	const { frames } = await stopFrames(page)
	const exit = frames.filter((f) => f.present && f.ending)
	// Removing the exit transition leaves no frame in motion here.
	expect(
		exit.filter((f) => f.opacity > 0.05 && f.opacity < 0.95).length,
	).toBeGreaterThanOrEqual(3)
	for (let i = 1; i < exit.length; i++)
		expect(exit[i]!.opacity).toBeLessThanOrEqual(exit[i - 1]!.opacity)
})

test('Controller: focus() moves focus to the bar from a button outside', async ({
	page,
}) => {
	await open(page, 'controller')
	await page.getByRole('button', { name: 'Focus menubar' }).click()
	await expect(trigger(page, 'File')).toBeFocused()
})

test('Rtl: Left moves to the next trigger', async ({ page }) => {
	await open(page, 'rtl')
	await trigger(page, 'קובץ').focus()
	await page.keyboard.press('ArrowLeft')
	await expect(trigger(page, 'עריכה')).toBeFocused()
})

test('NativeProps: id, data-*, class, style and handlers land on the bar', async ({
	page,
}) => {
	await open(page, 'native-props')
	const bar = page.getByRole('menubar', { name: 'Native' })
	await expect(bar).toHaveAttribute('id', 'native-menubar')
	await expect(bar).toHaveAttribute('data-testid', 'native-menubar')
	await expect(bar).toHaveAttribute('data-slot', 'menubar')
	await expect(bar).toHaveClass(/app-bar/)
	await expect(bar).toHaveClass(/x78zum5|menubar/)
	expect(
		await bar.evaluate((node) => getComputedStyle(node).paddingInlineStart),
	).toBe('4px')
	await trigger(page, 'File').focus()
	await page.keyboard.press('ArrowRight')
	await expect(page.locator('[data-readout="keys"]')).not.toHaveText('0')
})

test('composed from the layers: the same roles, keys, picks and look as the pre-bound bar', async ({
	page,
}) => {
	const clean = await open(page, 'composed-from-the-layers')
	const looks: string[] = []
	for (const name of ['Composed', 'Pre-bound']) {
		const bar = page.getByRole('menubar', { name })
		const file = bar.getByRole('menuitem', { name: 'File' })
		await file.focus()
		await page.keyboard.press('ArrowRight')
		const edit = bar.getByRole('menuitem', { name: 'Edit' })
		await expect(edit).toBeFocused()
		await page.keyboard.press('Enter')
		// Menus render in place, inside their bar.
		await expect(bar.getByRole('menuitem', { name: 'New' })).toBeFocused()
		await waitSettled(page, content)
		looks.push(
			await bar.locator(content).evaluate((node) => {
				const s = getComputedStyle(node)
				return `${s.borderTopLeftRadius} ${s.boxShadow !== 'none'}`
			}),
		)
		await page.keyboard.press('ArrowDown')
		await page.keyboard.press('Enter')
		await expect(page.locator('[data-readout="picked"]')).toHaveText(
			`${name.toLowerCase()} open`,
		)
		await expect(edit).toBeFocused()
		await waitGone(page, content)
		looks.push(
			await edit.evaluate((node) => getComputedStyle(node).paddingInlineStart),
		)
		// The pre-bound trigger wears the bar's look from the Menubar itself
		// (no `menubarStyle().trigger()` spread in the story): the same classes.
		looks.push((await edit.getAttribute('class')) ?? '')
	}
	expect(looks.slice(0, 3)).toEqual(looks.slice(3))
	clean()
})

test('unmounting leaves no menubar or menu nodes behind', async ({ page }) => {
	await openStory(page, 'fluid-menubar--basic')
	await skipOnDevServer(page)
	await trigger(page, 'File').click()
	await trigger(page, 'View').hover()
	await page.keyboard.press('Escape')
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot^="menu"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[data-slot^="menu"]'), {
			intervals: [100, 250, 500, 1000],
		})
		.toBe(0)
})
