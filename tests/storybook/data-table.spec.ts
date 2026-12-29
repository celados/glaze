import { expect, test, type Page } from '@playwright/test'

import { openStory } from './story'

const team = (page: Page) => page.getByRole('table', { name: 'Team' })
const column = (page: Page, name: string) =>
	team(page).getByRole('columnheader', { name: new RegExp(`^${name}`) })
const firstName = (page: Page) =>
	team(page).locator('tbody tr').first().locator('td').nth(1)

test('a header menu sorts its column', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--default')
	await page.getByRole('button', { name: 'Name' }).click()
	await page.getByRole('menuitem', { name: 'Sort descending' }).click()
	await expect(firstName(page)).toHaveText('Radia Perlman')
	await expect(team(page).locator('th').nth(1)).toHaveAttribute(
		'aria-sort',
		'descending',
	)
})

test('selected rows act through the bar and its ⌘K menu', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--default')
	const boxes = team(page).getByRole('checkbox', { name: 'Select row' })
	await boxes.nth(0).click()
	await boxes.nth(1).click()
	await expect(page.getByText('2 of 12 rows selected')).toBeVisible()
	const bar = page.getByRole('toolbar', { name: 'Selected rows' })
	await expect(bar).toContainText('2 selected')
	await page.keyboard.press('ControlOrMeta+k')
	await page.getByRole('option', { name: 'Suspend' }).click()
	await expect(page.locator('[data-readout="last-action"]')).toHaveText(
		'Suspended 2 people',
	)
	await bar.getByRole('button', { name: 'Clear selection' }).click()
	await expect(page.getByText('8 / 12 rows')).toBeVisible()
})

test('the header box selects every row the search leaves', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--default')
	await team(page).getByRole('checkbox', { name: 'Select all rows' }).click()
	await expect(page.getByText('12 of 12 rows selected')).toBeVisible()
})

test('search filters, Escape clears it and folds the field', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-data-table--default')
	await page.getByRole('button', { name: 'Search people' }).click()
	await page.keyboard.type('grace')
	await expect(team(page).locator('tbody tr')).toHaveCount(1)
	await page.keyboard.press('Escape')
	await expect(team(page).locator('tbody tr')).toHaveCount(8)
	await expect(
		page.getByRole('button', { name: 'Search people' }),
	).toBeFocused()
})

test('an empty search offers to clear it', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--empty')
	await expect(page.getByText('No one matches')).toBeVisible()
	await page.getByRole('button', { name: 'Clear search' }).click()
	await expect(team(page).locator('tbody tr')).toHaveCount(8)
})

test('the Columns menu hides a column', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--default')
	await page.getByRole('button', { name: 'Columns' }).click()
	await page.getByRole('menuitemcheckbox', { name: 'Email' }).click()
	await page.keyboard.press('Escape')
	await expect(team(page).locator('th', { hasText: 'Email' })).toHaveCount(0)
})

test('pages and a row menu', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--default')
	await page.getByRole('button', { name: 'Next page' }).click()
	await expect(page.getByText('Page 2 of 2')).toBeVisible()
	await expect(team(page).locator('tbody tr')).toHaveCount(4)
	await team(page).getByRole('button', { name: 'Row actions' }).first().click()
	await page.getByRole('menuitem', { name: 'Remove' }).click()
	// The page stays: a data change doesn't send it back to the first.
	await expect(page.getByText('3 / 11 rows')).toBeVisible()
})

test('frozen columns stay put while the table scrolls sideways', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-data-table--frozen-columns')
	const name = column(page, 'Name')
	const email = column(page, 'Email')
	const before = (await name.boundingBox())!.x
	const emailBefore = (await email.boundingBox())!.x
	await page
		.getByRole('region', { name: 'Team' })
		.evaluate((el) => (el.scrollLeft = 160))
	await expect
		.poll(async () => (await name.boundingBox())!.x)
		.toBeCloseTo(before, 0)
	// The columns between the frozen ones move under them.
	await expect
		.poll(async () => (await email.boundingBox())!.x)
		.toBeCloseTo(emailBefore - 160, 0)
})

test('the header menu freezes the columns up to it', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--frozen-columns')
	await page.getByRole('button', { name: 'Role' }).click()
	await page.getByRole('menuitem', { name: 'Freeze up to here' }).click()
	const role = column(page, 'Role')
	await expect(role).toHaveCSS('position', 'sticky')
	await page.getByRole('button', { name: 'Role' }).click()
	await page.getByRole('menuitem', { name: 'Unfreeze columns' }).click()
	await expect(role).not.toHaveCSS('position', 'sticky')
})

test('a header edge resizes its column by pointer and keys', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-data-table--frozen-columns')
	const email = column(page, 'Email')
	const width = async () => (await email.boundingBox())!.width
	const start = await width()
	const handle = page.getByRole('separator', { name: 'Resize Email' })
	const box = (await handle.boundingBox())!
	await page.mouse.move(box.x + 4, box.y + box.height / 2)
	await page.mouse.down()
	await page.mouse.move(box.x + 84, box.y + box.height / 2, { steps: 4 })
	await page.mouse.up()
	await expect.poll(width).toBeGreaterThan(start + 60)
	const dragged = await width()
	await handle.focus()
	await page.keyboard.press('ArrowLeft')
	await expect.poll(width).toBeCloseTo(dragged - 16, 0)
	await handle.dblclick()
	await expect.poll(width).toBeCloseTo(start, 0)
})

test('the header stays in view while rows scroll under it', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-data-table--sticky-header')
	const scroller = page.getByRole('region', { name: 'Team' })
	const head = column(page, 'Name')
	const top = (await head.boundingBox())!.y
	await scroller.evaluate((el) => (el.scrollTop = 140))
	await expect
		.poll(async () => (await head.boundingBox())!.y)
		.toBeCloseTo(top, 0)
})

test('rows move, select and open from the keyboard', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--keyboard')
	await page.getByRole('button', { name: 'Search people' }).click()
	// ArrowDown from the search goes to the first row.
	await page.keyboard.press('ArrowDown')
	const rows = team(page).locator('tbody tr')
	await expect(rows.nth(0)).toBeFocused()
	await page.keyboard.press('ArrowDown')
	await expect(rows.nth(1)).toBeFocused()
	await expect(rows.nth(1)).toHaveAttribute('tabindex', '0')
	await page.keyboard.press('x')
	await page.keyboard.press('Shift+ArrowDown')
	await expect(page.getByText('2 of 12 rows selected')).toBeVisible()
	await page.keyboard.press('Enter')
	await expect(page.locator('[data-readout="opened"]')).toHaveText(
		'Alan Turing',
	)
	await page.keyboard.press('Escape')
	await expect(page.getByText('8 / 12 rows')).toBeVisible()
	await page.keyboard.press('PageDown')
	await expect(page.getByText('Page 2 of 2')).toBeVisible()
	await expect(team(page).locator('tbody tr:focus')).toHaveCount(1)
})

test('shift-click selects a range and adds a sort', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--default')
	const boxes = team(page).getByRole('checkbox', { name: 'Select row' })
	await boxes.nth(0).click()
	await boxes.nth(4).click({ modifiers: ['Shift'] })
	await expect(page.getByText('5 of 12 rows selected')).toBeVisible()
	await page
		.getByRole('button', { name: 'Role' })
		.click({ modifiers: ['Shift'] })
	await page
		.getByRole('button', { name: 'Name' })
		.click({ modifiers: ['Shift'] })
	await expect(page.getByRole('menu')).toHaveCount(0)
	await expect(team(page).locator('th[aria-sort]')).toHaveCount(2)
})

test('a press dragged down the boxes selects the run it covers; Escape puts it back', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-data-table--default')
	const boxes = team(page).getByRole('checkbox', { name: 'Select row' })
	const centerOf = async (n: number) => {
		const b = (await boxes.nth(n).boundingBox())!
		return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
	}
	const from = await centerOf(1)
	// The pressed row answers on the press.
	await page.mouse.move(from.x, from.y)
	await page.mouse.down()
	await expect(boxes.nth(1)).toBeChecked()
	// A range, not a trail: down to the fifth row, back to the fourth.
	await page.mouse.move(from.x, (await centerOf(4)).y, { steps: 6 })
	await expect(page.getByText('4 of 12 rows selected')).toBeVisible()
	await page.mouse.move(from.x, (await centerOf(3)).y, { steps: 3 })
	await expect(page.getByText('3 of 12 rows selected')).toBeVisible()
	await page.mouse.up()
	// The release's click does not toggle the pressed row back.
	await expect(boxes.nth(1)).toBeChecked()
	await expect(page.getByText('3 of 12 rows selected')).toBeVisible()
	// Starting on a checked box clears; Escape mid-drag restores the selection.
	await page.mouse.move(from.x, from.y)
	await page.mouse.down()
	await page.mouse.move(from.x, (await centerOf(2)).y, { steps: 3 })
	await expect(page.getByText('1 of 12 rows selected')).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(page.getByText('3 of 12 rows selected')).toBeVisible()
	await page.mouse.up()
	await expect(page.getByText('3 of 12 rows selected')).toBeVisible()
	// A plain click still toggles one box; shift-click ranges from the drag's end.
	await boxes.nth(6).click()
	await expect(boxes.nth(6)).toBeChecked()
	await expect(page.getByText('4 of 12 rows selected')).toBeVisible()
})

// ── Editable cells (slice 3) ──

const tasks = (page: Page) => page.getByRole('table', { name: 'Tasks' })
const readout = (page: Page, name: string) =>
	page.locator(`[data-readout="${name}"]`)

test('a text cell writes on Enter and Escape puts it back', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-data-table--editable')
	const title = tasks(page).getByRole('textbox', { name: 'Title' }).first()
	await title.click()
	await title.fill('Draft the onboarding guide')
	await title.press('Enter')
	await expect(readout(page, 'tasks')).toContainText(
		'Draft the onboarding guide|doing',
	)
	await expect(tasks(page).locator('tbody tr').first()).toBeFocused()
	await title.click()
	await title.fill('Something else')
	await title.press('Escape')
	await expect(title).toHaveValue('Draft the onboarding guide')
	await expect(readout(page, 'tasks')).toContainText(
		'Draft the onboarding guide|doing',
	)
})

test('a select cell picks from its options', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--editable')
	await tasks(page)
		.getByRole('button', { name: 'Status: To do' })
		.first()
		.click()
	await page.getByRole('menuitemradio', { name: 'Done' }).click()
	await expect(readout(page, 'tasks')).toContainText(
		'Review the pricing page|done',
	)
})

test('a number cell parses, and a checkbox cell toggles', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--editable')
	const points = tasks(page).getByRole('textbox', { name: 'Points' }).nth(1)
	await points.click()
	await points.fill('13')
	await points.press('Enter')
	await expect(readout(page, 'tasks')).toContainText(
		'Review the pricing page|todo|13|false',
	)
	await points.click()
	await points.fill('lots')
	await points.press('Enter')
	await expect(points).toHaveValue('13')
	await tasks(page).getByRole('checkbox', { name: 'Urgent' }).nth(1).click()
	await expect(readout(page, 'tasks')).toContainText(
		'Review the pricing page|todo|13|true',
	)
})

test('⌘Z undoes an edit in the table and ⇧⌘Z redoes it', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--editable')
	await tasks(page).getByRole('checkbox', { name: 'Urgent' }).nth(1).click()
	await expect(readout(page, 'undo')).toHaveText('Edited urgent')
	await tasks(page).locator('tbody tr').nth(1).focus()
	await page.keyboard.press('ControlOrMeta+z')
	await expect(readout(page, 'tasks')).toContainText(
		'Review the pricing page|todo|2|false',
	)
	await expect(readout(page, 'undo')).toHaveText('Nothing to undo')
	await page.keyboard.press('ControlOrMeta+Shift+z')
	await expect(readout(page, 'tasks')).toContainText(
		'Review the pricing page|todo|2|true',
	)
})

test('Enter on a row goes to its first editor', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--editable')
	const row = tasks(page).locator('tbody tr').nth(2)
	await row.focus()
	await page.keyboard.press('Enter')
	await expect(row.getByRole('textbox', { name: 'Title' })).toBeFocused()
	await page.keyboard.press('Tab')
	await expect(row.getByRole('button', { name: /^Status:/ })).toBeFocused()
})

test('a removed member comes back with ⌘Z', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--default')
	await team(page).getByRole('button', { name: 'Row actions' }).first().click()
	await page.getByRole('menuitem', { name: 'Remove' }).click()
	await expect(page.getByText('8 / 11 rows')).toBeVisible()
	await team(page).locator('tbody tr').first().focus()
	await page.keyboard.press('ControlOrMeta+z')
	await expect(page.getByText('8 / 12 rows')).toBeVisible()
})

// ── Review fixes ──

test('removing a row keeps the page; emptying the last page steps back', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-data-table--default')
	await page.getByRole('button', { name: 'Next page' }).click()
	await expect(page.getByText('Page 2 of 2')).toBeVisible()
	await team(page).getByRole('button', { name: 'Row actions' }).first().click()
	await page.getByRole('menuitem', { name: 'Remove' }).click()
	await expect(page.getByText('Page 2 of 2')).toBeVisible()
	await expect(team(page).locator('tbody tr')).toHaveCount(3)
	const boxes = team(page).getByRole('checkbox', { name: 'Select row' })
	for (let i = 0; i < 3; i++) await boxes.nth(i).click()
	await page.keyboard.press('ControlOrMeta+k')
	await page.getByRole('option', { name: 'Remove from team' }).click()
	await expect(page.getByText('Page 1 of 1')).toBeVisible()
	await expect(team(page).locator('tbody tr')).toHaveCount(8)
})

test('the selection bar counts only rows the search leaves', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-data-table--default')
	const boxes = team(page).getByRole('checkbox', { name: 'Select row' })
	for (let i = 0; i < 3; i++) await boxes.nth(i).click()
	const bar = page.getByRole('toolbar', { name: 'Selected rows' })
	await expect(bar).toContainText('3 selected')
	await page.getByRole('button', { name: 'Search people' }).click()
	await page.keyboard.type('grace')
	await expect(bar).toContainText('1 selected')
})

test('a select editor opens from the keyboard', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--editable')
	const row = tasks(page).locator('tbody tr').nth(1)
	await row.focus()
	await page.keyboard.press('Enter')
	await page.keyboard.press('Tab')
	await expect(row.getByRole('button', { name: /^Status:/ })).toBeFocused()
	await page.keyboard.press('ArrowDown')
	await expect(page.getByRole('menuitemradio', { name: 'Done' })).toBeVisible()
	await page.getByRole('menuitemradio', { name: 'Done' }).click()
	await expect(readout(page, 'tasks')).toContainText(
		'Review the pricing page|done',
	)
})

test('a box toggled twice leaves no undo step', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--editable')
	const box = tasks(page).getByRole('checkbox', { name: 'Urgent' }).nth(1)
	await box.click()
	await box.click()
	await expect(readout(page, 'undo')).toHaveText('Nothing to undo')
})

test('sorting goes back to the first page', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--default')
	await page.getByRole('button', { name: 'Next page' }).click()
	await expect(page.getByText('Page 2 of 2')).toBeVisible()
	await page.getByRole('button', { name: 'Name' }).click()
	await page.getByRole('menuitem', { name: 'Sort descending' }).click()
	await expect(page.getByText('Page 1 of 2')).toBeVisible()
	await expect(firstName(page)).toHaveText('Radia Perlman')
})

// ── Live data ──

const updates = (page: Page) => page.locator('[data-readout="updates"]')
const ticks = async (page: Page) => Number(await updates(page).textContent())

test('an open row menu stays open while the rows are replaced', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-data-table--live-updates')
	const ada = team(page).locator('tbody tr', { hasText: 'Ada Lovelace' })
	await ada.getByRole('button', { name: 'Row actions' }).click()
	const menuItem = page.getByRole('menuitem', { name: 'Make admin' })
	await expect(menuItem).toBeVisible()
	const from = await ticks(page)
	// New objects for every row, and Ada's day flips: the text updates in place.
	await expect
		.poll(() => ticks(page), { timeout: 5000 })
		.toBeGreaterThan(from + 1)
	await expect(menuItem).toBeVisible()
	await expect(ada).toContainText(/Nov 2[89]/)
	const before = await ada.locator('td').nth(5).textContent()
	await expect
		.poll(() => ada.locator('td').nth(5).textContent(), { timeout: 3000 })
		.not.toBe(before)
	await expect(menuItem).toBeVisible()
	await menuItem.click()
	await expect(ada).toContainText('Admin')
})

test('a focused editor keeps focus and its text while the rows are replaced', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-data-table--live-updates')
	const title = tasks(page).getByRole('textbox', { name: 'Title' }).first()
	await title.click()
	await page.keyboard.press('ControlOrMeta+a')
	await page.keyboard.type('Draft the guide')
	const from = await ticks(page)
	await expect
		.poll(() => ticks(page), { timeout: 5000 })
		.toBeGreaterThan(from + 1)
	await expect(title).toBeFocused()
	await expect(title).toHaveValue('Draft the guide')
	await title.press('Enter')
	await expect(readout(page, 'tasks')).toContainText('Draft the guide|doing')
})

test('unknown data shows skeleton rows and counts nothing', async ({
	page,
}) => {
	await openStory(page, 'patterns-blocks-data-table--loading')
	await expect(team(page).locator('tbody tr[aria-hidden="true"]')).toHaveCount(
		8,
	)
	await expect(page.getByText(/rows$/)).toHaveCount(0)
	await expect(page.getByText(/^Page /)).toHaveCount(0)
	await expect(
		page.getByRole('button', { name: 'Search people' }),
	).toBeDisabled()
	await expect(page.getByRole('button', { name: 'Columns' })).toBeDisabled()
})

test('a link row action is a menuitem with an href', async ({ page }) => {
	await openStory(page, 'patterns-blocks-data-table--default')
	await team(page).getByRole('button', { name: 'Row actions' }).first().click()
	const link = page.getByRole('menuitem', { name: 'Open profile' })
	await expect(link).toHaveAttribute('href', '#member-1')
	await expect(link).toHaveJSProperty('tagName', 'A')
})
