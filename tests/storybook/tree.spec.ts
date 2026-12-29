import { expect, test, type Page } from '@playwright/test'

import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// The Tree on UI SDK (docs/ui-sdk-migration/components/tree.md): what a user
// and assistive technology observe, against UI SDK's contract. Keyboard, focus
// and ARIA scenarios as data are in tests/conformance/tree.contract.ts.

async function open(page: Page, id: string) {
	const errors = collectErrors(page)
	await openStory(page, `fluid-tree--${id}`)
	return errors
}

const item = (page: Page, name: string) =>
	page.getByRole('treeitem', { name, exact: true })
/** An item's row: a branch's box also holds its children. */
const row = (page: Page, name: string) =>
	item(page, name).locator('[data-slot="tree-label"]').first()
/** Waits for the groups to finish sliding. */
const settled = (page: Page) =>
	page.waitForFunction(() => document.getAnimations().length === 0)

test('semantics: levels, expansion and the chosen file', async ({ page }) => {
	const errors = await open(page, 'default')
	const tree = page.getByRole('tree', { name: 'Files' })
	await expect(tree).toBeVisible()
	await expect(item(page, 'app')).toHaveAttribute('aria-level', '1')
	await expect(item(page, 'app')).toHaveAttribute('aria-expanded', 'true')
	await expect(item(page, 'components')).toHaveAttribute(
		'aria-expanded',
		'false',
	)
	await expect(item(page, 'layout.tsx')).toHaveAttribute('aria-level', '2')
	await expect(item(page, 'page.tsx').first()).toHaveAttribute(
		'aria-selected',
		'true',
	)
	// A leaf has no expanded state.
	expect(await item(page, 'README.md').getAttribute('aria-expanded')).toBeNull()
	expect(errors).toEqual([])
})

test('a press on a folder chooses and toggles it (UI SDK expandOnPress); a file is chosen', async ({
	page,
}) => {
	const errors = await open(page, 'default')
	const components = item(page, 'components')
	await row(page, 'components').click()
	await expect(components).toHaveAttribute('aria-expanded', 'true')
	await expect(item(page, 'button.tsx')).toBeVisible()
	await expect(page.locator('[data-readout="value"]')).toHaveText('components')
	await row(page, 'components').click()
	await expect(components).toHaveAttribute('aria-expanded', 'false')
	await expect(item(page, 'button.tsx')).toBeHidden()
	await row(page, 'README.md').click()
	await expect(page.locator('[data-readout="value"]')).toHaveText('README.md')
	await expect(item(page, 'README.md')).toHaveAttribute('aria-selected', 'true')
	expect(errors).toEqual([])
})

test('keyboard: one tab stop, arrows move, collapse, expand and enter folders', async ({
	page,
}) => {
	const errors = await open(page, 'collapsed')
	await page.keyboard.press('Tab')
	const app = item(page, 'app')
	await expect(app).toBeFocused()
	await page.keyboard.press('ArrowRight')
	await expect(app).toHaveAttribute('aria-expanded', 'true')
	await page.keyboard.press('ArrowRight')
	await expect(item(page, 'layout.tsx')).toBeFocused()
	await page.keyboard.press('ArrowLeft')
	await expect(app).toBeFocused()
	await page.keyboard.press('ArrowLeft')
	await expect(app).toHaveAttribute('aria-expanded', 'false')
	await page.keyboard.press('ArrowDown')
	await expect(item(page, 'components')).toBeFocused()
	await page.keyboard.press('End')
	await expect(item(page, 'README.md')).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(page.locator('[data-readout="value"]')).toHaveText('README.md')
	expect(errors).toEqual([])
})

test('a branch shows its chevron, which turns as it opens; a leaf keeps the slot hidden', async ({
	page,
}) => {
	const errors = await open(page, 'collapsed')
	const indicator = (name: string) =>
		row(page, name).locator('[data-slot="tree-indicator"]')
	await expect(indicator('components')).toBeVisible()
	await expect(indicator('README.md')).toBeHidden()
	const turn = () =>
		indicator('components').evaluate((el) => getComputedStyle(el).transform)
	expect(await turn()).toBe('none')
	await row(page, 'components').click()
	await settled(page)
	expect(await turn()).not.toBe('none')
	expect(errors).toEqual([])
})

test('disabled: rows stay focusable but never choose or expand', async ({
	page,
}) => {
	const errors = await open(page, 'disabled')
	await expect(page.getByRole('tree', { name: 'Files' })).toHaveAttribute(
		'aria-disabled',
		'true',
	)
	await page.keyboard.press('Tab')
	await expect(item(page, 'app')).toBeFocused()
	await page.keyboard.press('ArrowDown')
	await expect(item(page, 'layout.tsx')).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(item(page, 'layout.tsx')).not.toHaveAttribute(
		'aria-selected',
		'true',
	)
	expect(errors).toEqual([])
})

test('a disabled item in an enabled tree is skipped by choice, not by focus', async ({
	page,
}) => {
	const errors = await open(page, 'default')
	await row(page, 'components').click()
	await settled(page)
	const card = item(page, 'card.tsx')
	await expect(card).toHaveAttribute('aria-disabled', 'true')
	await row(page, 'card.tsx').click({ force: true })
	await expect(page.locator('[data-readout="value"]')).toHaveText('components')
	expect(errors).toEqual([])
})

test('multiple: a press toggles one item, Shift extends a range', async ({
	page,
}) => {
	const errors = await open(page, 'multiple')
	const value = page.locator('[data-readout="value"]')
	await expect(page.getByRole('tree', { name: 'Files' })).toHaveAttribute(
		'aria-multiselectable',
		'true',
	)
	await row(page, 'README.md').click()
	await expect(value).toHaveText('package.json,README.md')
	await row(page, 'package.json').click()
	await expect(value).toHaveText('README.md')
	await row(page, 'layout.tsx').click()
	await row(page, 'settings').click({ modifiers: ['Shift'] })
	await expect(value).toContainText('app/layout.tsx')
	await expect(value).toContainText('app/page.tsx')
	expect(errors).toEqual([])
})

test('icons: composed items with glyphs and nested children', async ({
	page,
}) => {
	const errors = await open(page, 'icons')
	const src = item(page, 'src')
	await expect(src).toHaveAttribute('aria-expanded', 'true')
	await expect(item(page, 'index.ts')).toHaveAttribute('aria-level', '2')
	// The chevron and the folder glyph, on a composed branch too.
	await expect(row(page, 'src').locator('svg')).toHaveCount(2)
	for (const glyph of await row(page, 'src').locator('svg').all())
		await expect(glyph).toBeVisible()
	await row(page, 'src').click()
	await expect(src).toHaveAttribute('aria-expanded', 'false')
	expect(errors).toEqual([])
})

test('controller: expands and collapses every branch from paths', async ({
	page,
}) => {
	const errors = await open(page, 'controller')
	await page.getByRole('button', { name: 'Expand all' }).click()
	await expect(item(page, 'util.ts')).toBeVisible()
	await expect(item(page, 'lib')).toHaveAttribute('aria-expanded', 'true')
	await page.getByRole('button', { name: 'Collapse all' }).click()
	await expect(item(page, 'src')).toHaveAttribute('aria-expanded', 'false')
	await expect(item(page, 'index.ts')).toBeHidden()
	expect(errors).toEqual([])
})

test('composed from the layers: the same roles, levels, toggle and choice as the pre-bound tree', async ({
	page,
}) => {
	const errors = await open(page, 'composed-from-the-layers')
	for (const name of ['Composed docs', 'Pre-bound docs']) {
		const tree = page.getByRole('tree', { name })
		const guides = tree.getByRole('treeitem', { name: 'guides', exact: true })
		const start = tree.getByRole('treeitem', { name: 'start.md' })
		const label = (item: typeof guides) =>
			item.locator('[data-slot="tree-label"]').first()
		await expect(guides).toHaveAttribute('aria-expanded', 'true')
		await expect(start).toHaveAttribute('aria-level', '2')
		await expect(label(guides).locator('svg')).toBeVisible()
		await label(guides).click()
		await expect(guides).toHaveAttribute('aria-expanded', 'false')
		await expect(start).toBeHidden()
		const index = tree.getByRole('treeitem', { name: 'index.md' })
		await label(index).click()
		await expect(index).toHaveAttribute('aria-selected', 'true')
		await expect(label(index).locator('svg')).toBeHidden()
	}
	expect(errors).toEqual([])
})

test('data items with href: the label is a link that a press and Enter follow', async ({
	page,
}) => {
	const errors = await open(page, 'links')
	const link = item(page, 'Theming').locator('a[data-slot="tree-label"]')
	await expect(link).toHaveAttribute('href', '#theming')
	await link.click()
	await expect(page).toHaveURL(/#theming$/)
	await expect(item(page, 'Theming')).toHaveAttribute('aria-current', 'page')
	await item(page, 'Changelog').focus()
	await page.keyboard.press('Enter')
	await expect(page).toHaveURL(/#changelog$/)
	await expect(item(page, 'Changelog')).toHaveAttribute('aria-current', 'page')
	expect(errors).toEqual([])
})

test('checkable: each row shows its checked, mixed or unchecked box; a press on it and Space toggle it', async ({
	page,
}) => {
	const errors = await open(page, 'checkable')
	const box = (name: string) =>
		item(page, name).locator('[data-slot="tree-checkbox"]').first()
	const drawn = (name: string, mark: 'check' | 'dash') =>
		box(name)
			.locator('path')
			.nth(mark === 'check' ? 0 : 1)
			.evaluate((n) => parseFloat(getComputedStyle(n).strokeDashoffset))
	const marks = async (name: string) =>
		`${await drawn(name, 'check')}/${await drawn(name, 'dash')}`
	await expect(box('Vue')).toBeVisible()
	await expect(box('Vue')).toHaveCSS('cursor', 'pointer')
	await expect(item(page, 'React')).toHaveAttribute('aria-checked', 'true')
	await expect(item(page, 'Frontend')).toHaveAttribute('aria-checked', 'mixed')
	await expect.poll(() => marks('React')).toBe('0/1')
	await expect.poll(() => marks('Frontend')).toBe('1/0')
	await expect.poll(() => marks('Vue')).toBe('1/1')
	await box('Vue').click()
	await expect(item(page, 'Vue')).toHaveAttribute('aria-checked', 'true')
	await expect(page.locator('[data-readout="checked"]')).toHaveText('react,vue')
	await expect.poll(() => marks('Vue')).toBe('0/1')
	// A disabled item keeps its check, and its box takes no press.
	await page.keyboard.press('ArrowDown')
	await expect(item(page, 'Svelte')).toBeFocused()
	await page.keyboard.press('Space')
	await expect(item(page, 'Svelte')).toHaveAttribute('aria-checked', 'false')
	await expect(box('Svelte')).toHaveCSS('cursor', 'default')
	await page.keyboard.press('Home')
	await page.keyboard.press('ArrowDown')
	await expect(item(page, 'React')).toBeFocused()
	await page.keyboard.press('Space')
	await expect(page.locator('[data-readout="checked"]')).toHaveText('vue')
	await expect.poll(() => marks('React')).toBe('1/1')
	await expect(item(page, 'Frontend')).toHaveAttribute('aria-checked', 'mixed')
	// A tree without `checkable` has no boxes.
	await openStory(page, 'fluid-tree--default')
	await expect(page.locator('[data-slot="tree-checkbox"]')).toHaveCount(0)
	expect(errors).toEqual([])
})

test("children as a function receive the item's state, not its group's", async ({
	page,
}) => {
	const errors = await open(page, 'item-state')
	await expect(item(page, 'level 1, branch true')).toHaveAttribute(
		'aria-level',
		'2',
	)
	expect(errors).toEqual([])
})

test('native class, style, id, data and handlers all land on the treeitem', async ({
	page,
}) => {
	const errors = await open(page, 'native')
	const host = page.getByTestId('native-item')
	await expect(host).toHaveRole('treeitem')
	await expect(host).toHaveAttribute('id', 'native-readme')
	await expect(host).toHaveClass(/\bapp-item\b/)
	expect(
		await host.evaluate((n) =>
			(n as HTMLElement).style.getPropertyValue('--app-mark'),
		),
	).toBe('1')
	await expect(page.locator('[data-slot="tree-label"].app-item')).toHaveCount(0)
	// Glaze's row look stays on the label.
	await expect(host.locator('[data-slot="tree-label"]')).toHaveCSS(
		'cursor',
		'pointer',
	)
	await host.focus()
	await page.keyboard.press('ArrowDown')
	await expect(page.locator('[data-readout="keys"]')).toHaveText('1')
	expect(errors).toEqual([])
})

test('leak: an unmounted tree leaves no detached parts', async ({ page }) => {
	await openStory(page, 'fluid-tree--default')
	await skipOnDevServer(page)
	await row(page, 'components').click()
	await row(page, 'README.md').click()
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot^="tree"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[data-slot^="tree"]'), {
			intervals: [100, 250, 500, 1000],
		})
		.toBe(0)
})
