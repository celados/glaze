import { expect, test, type Locator, type Page } from '@playwright/test'

import { collectErrors, openStory } from './story'

// Patterns/Blocks/Drag and drop: UI SDK's createReorder, createTransfer and
// createTreeReorder under the Glaze dnd styles. Pointer drags are pointer
// events (a press, 3px of travel, a release), driven with the mouse.

const story = (name: string) => `patterns-blocks-drag-and-drop--${name}`

const texts = (items: Locator) =>
	items.evaluateAll((elements) =>
		elements.map((element) => element.textContent!.trim()),
	)

/** Press on `from`, travel in steps to `to` at the given fraction, release. */
async function drag(
	page: Page,
	from: Locator,
	to: Locator,
	at: { x: number; y: number } = { x: 0.5, y: 0.5 },
) {
	const a = (await from.boundingBox())!
	const b = (await to.boundingBox())!
	await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
	await page.mouse.down()
	await page.mouse.move(b.x + b.width * at.x, b.y + b.height * at.y, {
		steps: 12,
	})
	await page.mouse.up()
}

test.describe('list', () => {
	const rows = (page: Page) =>
		page.getByRole('list', { name: 'Tasks' }).getByRole('listitem')

	test('a row reorders by dragging its handle', async ({ page }) => {
		const errors = collectErrors(page)
		await openStory(page, story('list'))
		await drag(
			page,
			page.getByRole('button', {
				name: 'Reorder Organize a team-building event',
			}),
			rows(page).nth(2),
			{ x: 0.5, y: 0.8 },
		)
		const order = await texts(rows(page))
		expect(order.slice(0, 3).map((t) => t.slice(0, 12))).toEqual([
			'Create and m',
			'Update compa',
			'Organize a t',
		])
		expect(errors).toEqual([])
	})

	test('Space picks a row up from its handle, the arrows move it', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, story('list'))
		const handle = page.getByRole('button', {
			name: 'Reorder Organize a team-building event',
		})
		await handle.focus()
		await page.keyboard.press('Space')
		await page.keyboard.press('ArrowDown')
		await page.keyboard.press('ArrowDown')
		await page.keyboard.press('Space')
		expect((await texts(rows(page)))[2]).toMatch(/^Organize a team-building/)
		await expect(handle).toBeFocused()
		// Escape puts a picked-up row back.
		await page.keyboard.press('Space')
		await page.keyboard.press('Home')
		await page.keyboard.press('Escape')
		expect((await texts(rows(page)))[2]).toMatch(/^Organize a team-building/)
		expect(errors).toEqual([])
	})

	test('the Move menu reorders and keeps focus on its trigger', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, story('list'))
		const trigger = page.getByRole('button', {
			name: 'Move Organize a team-building event',
		})
		await trigger.focus()
		await page.keyboard.press('Enter')
		const menu = page.getByRole('menu', {
			name: 'Move Organize a team-building event',
		})
		await expect(menu).toBeVisible()
		await expect(menu.getByRole('menuitem', { name: 'Move up' })).toBeDisabled()
		await menu.getByRole('menuitem', { name: 'Move to bottom' }).click()
		await expect(menu).toBeHidden()
		expect((await texts(rows(page))).at(-1)).toMatch(/^Organize a team/)
		await expect(trigger).toBeFocused()
		expect(errors).toEqual([])
	})
})

test.describe('board', () => {
	const cards = (page: Page, column: string) =>
		page.getByRole('list', { name: `${column} cards` }).getByRole('listitem')

	test('a card drags into another column, even an empty one', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, story('board'))
		await drag(
			page,
			cards(page, 'Confluence').first(),
			page.getByRole('list', { name: 'Loom cards' }),
		)
		await expect(cards(page, 'Loom')).toHaveCount(1)
		await expect(cards(page, 'Loom').first()).toContainText('Ada Lovelace')
		await expect(cards(page, 'Confluence')).toHaveCount(3)
		expect(errors).toEqual([])
	})

	test('Space and Right carry a focused card to the next column', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, story('board'))
		await cards(page, 'Confluence').first().focus()
		await page.keyboard.press('Space')
		await page.keyboard.press('ArrowRight')
		await page.keyboard.press('Space')
		await expect(cards(page, 'Jira')).toHaveCount(4)
		await expect(
			page.getByRole('listitem').filter({ hasText: 'Ada Lovelace' }),
		).toBeFocused()
		expect(errors).toEqual([])
	})

	test('a card menu moves it to another column; a column menu moves the column', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, story('board'))
		await page.getByRole('button', { name: 'Move Grace Hopper' }).click()
		await page.getByRole('menuitem', { name: 'Trello' }).click()
		await expect(cards(page, 'Trello').last()).toContainText('Grace Hopper')
		await expect(
			page.getByRole('button', { name: 'Move Grace Hopper' }),
		).toBeFocused()
		await page.getByRole('button', { name: 'Confluence actions' }).click()
		await page.getByRole('menuitem', { name: 'Move right' }).click()
		const columns = page.locator('section[aria-label]')
		await expect(columns).toHaveCount(4)
		expect(
			await columns.evaluateAll((elements) =>
				elements.map((element) => element.getAttribute('aria-label')),
			),
		).toEqual(['Jira', 'Confluence', 'Trello', 'Loom'])
		expect(errors).toEqual([])
	})
})

test.describe('tree', () => {
	const items = (page: Page) =>
		page.getByRole('tree', { name: 'Items' }).getByRole('treeitem')
	const outline = (page: Page) =>
		items(page).evaluateAll((elements) =>
			elements.map(
				(element) =>
					`${element.getAttribute('aria-level')} ${element.textContent!.trim()}`,
			),
		)

	test('a row moves with its children by the keyboard', async ({ page }) => {
		const errors = collectErrors(page)
		await openStory(page, story('tree'))
		await items(page).filter({ hasText: 'Item 3' }).focus()
		await page.keyboard.press('Space')
		await page.keyboard.press('Home')
		await page.keyboard.press('Space')
		expect((await outline(page))[0]).toBe('1 Item 3')
		// Item 1 and its three children follow, unchanged.
		expect((await outline(page)).slice(1, 5)).toEqual([
			'1 Item 1',
			'2 Item 1.1',
			'2 Item 1.2',
			'2 Item 1.3 (draft)',
		])
		expect(errors).toEqual([])
	})

	test('a draft takes no children: the drop is refused', async ({ page }) => {
		const errors = collectErrors(page)
		await openStory(page, story('tree'))
		const before = await outline(page)
		const draft = items(page).filter({ hasText: 'Item 4 (draft)' })
		const a = (await items(page).filter({ hasText: 'Item 3' }).boundingBox())!
		const b = (await draft.boundingBox())!
		await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
		await page.mouse.down()
		// Below the draft and to the right: one level in, under the draft.
		await page.mouse.move(b.x + b.width / 2, b.y + b.height * 0.9, {
			steps: 8,
		})
		await page.mouse.move(b.x + b.width / 2 + 60, b.y + b.height * 0.9, {
			steps: 8,
		})
		await page.mouse.up()
		expect(await outline(page)).toEqual(before)
		// The Move menu offers no indent into a draft either: with Item 3 moved
		// below Item 4 (draft), indenting it would make it the draft's child.
		await page.getByRole('button', { name: 'Move Item 3' }).click()
		const moveMenu = page.getByRole('menu', { name: 'Move Item 3' })
		await moveMenu.getByRole('menuitem', { name: 'Move down' }).click()
		await expect(moveMenu).toBeHidden()
		expect((await outline(page)).slice(-2)).toEqual([
			'1 Item 4 (draft)',
			'1 Item 3',
		])
		await page.getByRole('button', { name: 'Move Item 3' }).click()
		await expect(
			page.getByRole('menuitem', { name: 'Indent (into item above)' }),
		).toBeDisabled()
		expect(errors).toEqual([])
	})

	test('Right and Left open and close a parent', async ({ page }) => {
		const errors = collectErrors(page)
		await openStory(page, story('tree'))
		const parent = items(page)
			.filter({ hasText: /^Item 1/ })
			.first()
		await parent.focus()
		await expect(parent).toHaveAttribute('aria-expanded', 'true')
		await page.keyboard.press('ArrowLeft')
		await expect(parent).toHaveAttribute('aria-expanded', 'false')
		await expect(items(page)).toHaveCount(6)
		await page.keyboard.press('ArrowRight')
		await expect(items(page)).toHaveCount(9)
		// Open: Right goes to the first child, Left comes back to the parent.
		await page.keyboard.press('ArrowRight')
		const child = items(page).nth(1)
		await expect(child).toBeFocused()
		await expect(child).toHaveAttribute('aria-level', '2')
		await page.keyboard.press('ArrowLeft')
		await expect(parent).toBeFocused()
		expect(errors).toEqual([])
	})
})
