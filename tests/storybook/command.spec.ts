import { expect, test, type Page } from '@playwright/test'

import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, settle, switchStory } from './story'

// The Command on UI SDK (docs/ui-sdk-migration/components/command.md): what a
// user and assistive technology observe, against UI SDK's contract. Keyboard,
// focus and ARIA scenarios as data are in tests/conformance/command.contract.ts.
// UI SDK's CommandItem inside a CommandGroup logs a dev-only untracked-read
// warning (a console warning, not an error; components/command.md, "Gaps").

async function open(page: Page, id: string) {
	const errors = collectErrors(page)
	await openStory(page, `fluid-command--${id}`)
	return errors
}

/** The row `aria-activedescendant` names: the highlight. */
const highlighted = (page: Page, input: string) =>
	page
		.getByRole('combobox', { name: input })
		.evaluate(
			(el) =>
				document.getElementById(el.getAttribute('aria-activedescendant') ?? '')
					?.textContent ?? '',
		)

test('semantics: a field over an open list of named groups, the first row highlighted', async ({
	page,
}) => {
	const errors = await open(page, 'basic')
	const input = page.getByRole('combobox', { name: 'Search commands' })
	await expect(input).toHaveAttribute('aria-expanded', 'true')
	await expect(
		page.getByRole('group', { name: 'Suggestions' }).getByRole('option'),
	).toHaveText(['Calendar', 'Search emoji', 'Calculator'])
	await expect(
		page.getByRole('group', { name: 'Settings' }).getByRole('option'),
	).toHaveCount(3)
	await input.focus()
	await expect.poll(() => highlighted(page, 'Search commands')).toBe('Calendar')
	expect(errors).toEqual([])
})

test('the whole field row focuses the input: a press near its top edge or on the glass, then typing lands in it', async ({
	page,
}) => {
	const errors = await open(page, 'basic')
	const input = page.getByRole('combobox', { name: 'Search commands' })
	// FF's 24px line box in a 48px row: the input's own box fills the row.
	const box = await input.evaluate((el) => {
		const row = el.parentElement!.getBoundingClientRect()
		const s = getComputedStyle(el)
		return { row, lineHeight: s.lineHeight }
	})
	expect(box.lineHeight).toBe('24px')
	const blur = () => input.evaluate((el) => (el as HTMLInputElement).blur())
	await blur()
	await page.mouse.click(box.row.x + box.row.width / 2, box.row.y + 3)
	await expect(input).toBeFocused()
	await page.keyboard.type('cal')
	await expect(input).toHaveValue('cal')
	await blur()
	// The glass, at the row's leading edge.
	await page.mouse.click(box.row.x + 4, box.row.y + box.row.height / 2)
	await expect(input).toBeFocused()
	await page.keyboard.type('c')
	await expect(input).toHaveValue('calc')
	expect(errors).toEqual([])
})

test('the field row is 48px over its own hairline', async ({ page }) => {
	const errors = await open(page, 'basic')
	const input = page.getByRole('combobox', { name: 'Search commands' })
	const row = await input.evaluate((el) => {
		const node = el.parentElement!
		return { box: node.offsetHeight, inside: node.clientHeight }
	})
	expect(row).toEqual({ box: 49, inside: 48 })
	expect(errors).toEqual([])
})

test('groups sit 4px apart', async ({ page }) => {
	const errors = await open(page, 'long-grouped-list')
	const groups = page.getByRole('group')
	const [first, second] = [
		(await groups.nth(0).boundingBox())!,
		(await groups.nth(1).boundingBox())!,
	]
	expect(second.y - (first.y + first.height)).toBeCloseTo(4, 0)
	expect(errors).toEqual([])
})

test('keyboard: arrows skip the disabled row, Home and End stay in the field, Enter runs; focus stays in the field', async ({
	page,
}) => {
	const errors = await open(page, 'basic')
	const input = page.getByRole('combobox', { name: 'Search commands' })
	await input.focus()
	await input.press('ArrowDown')
	await expect
		.poll(() => highlighted(page, 'Search commands'))
		.toBe('Search emoji')
	await input.press('ArrowDown')
	await expect
		.poll(() => highlighted(page, 'Search commands'))
		.toMatch(/^Profile/)
	// Home and End move the caret, not the highlight.
	await input.press('End')
	await expect
		.poll(() => highlighted(page, 'Search commands'))
		.toMatch(/^Profile/)
	await input.press('ArrowUp')
	await expect
		.poll(() => highlighted(page, 'Search commands'))
		.toBe('Search emoji')
	await input.press('Enter')
	await expect(page.locator('[data-readout="ran"]')).toHaveText('emoji')
	await expect(input).toBeFocused()
	expect(errors).toEqual([])
})

test('filtering marks the match; nothing matching shows the empty line', async ({
	page,
}) => {
	const errors = await open(page, 'basic')
	const input = page.getByRole('combobox', { name: 'Search commands' })
	await input.fill('bil')
	await expect(page.getByRole('option')).toHaveText([/^Billing/])
	await expect(page.getByRole('option').locator('mark')).toHaveText('Bil')
	await input.fill('zzzz')
	await expect(page.getByRole('option')).toHaveCount(0)
	await expect(page.getByText('No results found.')).toBeVisible()
	expect(errors).toEqual([])
})

test('the highlighted row is filled: one surface under it, following the keyboard, the filter and the pointer leaving', async ({
	page,
}) => {
	const errors = await open(page, 'basic')
	const input = page.getByRole('combobox', { name: 'Search commands' })
	const surface = page.locator('[data-slot="fluid-hover-highlight"]').last()
	const lit = page.locator('[role="option"][data-highlighted]')
	const fill = (target: typeof surface) =>
		target.evaluate((node) => getComputedStyle(node).backgroundColor)
	// The surface sits on the lit row, visibly filled; the row itself draws none.
	const onLit = async () => {
		if ((await surface.count()) === 0 || (await lit.count()) !== 1) return false
		const [a, b] = [(await surface.boundingBox())!, (await lit.boundingBox())!]
		return (
			Math.abs(a.y - b.y) < 1 &&
			Math.abs(a.height - b.height) < 1 &&
			(await fill(surface)) !== 'rgba(0, 0, 0, 0)' &&
			Number(await surface.evaluate((node) => getComputedStyle(node).opacity)) >
				0.9
		)
	}
	await input.focus()
	await expect(lit).toHaveText('Calendar')
	await expect.poll(onLit).toBe(true)
	expect(await fill(lit)).toBe('rgba(0, 0, 0, 0)')
	await input.press('ArrowDown')
	await expect(lit).toHaveText('Search emoji')
	await expect.poll(onLit).toBe(true)
	// Filtering renumbers the rows: the surface follows the new highlight.
	await input.fill('bil')
	await expect(lit).toHaveText(/^Billing/)
	await expect.poll(onLit).toBe(true)
	await input.fill('')
	await expect.poll(onLit).toBe(true)
	// The pointer moves the highlight; leaving the list keeps it (focus stays in
	// the field), and the surface with it.
	const settings = page.getByRole('option', { name: /^Billing/ })
	const box = (await settings.boundingBox())!
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
		steps: 4,
	})
	await expect(settings).toHaveAttribute('data-highlighted', '')
	await expect.poll(onLit).toBe(true)
	// Out sideways, past the panel, without crossing another row.
	const panel = (await page
		.locator('[data-slot="command"]')
		.first()
		.boundingBox())!
	await page.mouse.move(panel.x + panel.width + 24, box.y + box.height / 2, {
		steps: 4,
	})
	await expect(settings).toHaveAttribute('data-highlighted', '')
	await expect.poll(onLit).toBe(true)
	expect(errors).toEqual([])
})

test('shortcuts show as keycaps and run their command', async ({ page }) => {
	const errors = await open(page, 'basic')
	const profile = page.getByRole('option', { name: /^Profile/ })
	await expect(profile).toHaveAttribute('aria-keyshortcuts', /P$/)
	// The keycaps follow the label in the row's text.
	await expect(profile).not.toHaveText('Profile')
	// FF's KeyCaps: one cap per key (⌘/Ctrl, ⇧/Shift, P), 18px tall with 2px
	// corners; a symbol key in the sans face, a letter in the mono face.
	const shortcut = profile.locator('[data-slot="command-shortcut"]')
	await expect(shortcut).toHaveAttribute('aria-hidden', 'true')
	const caps = shortcut.locator('kbd')
	await expect(caps).toHaveText([/⌘|Ctrl/, /⇧|Shift/, /P/])
	const looks = await caps.evaluateAll((els) =>
		els.map((el) => {
			const s = getComputedStyle(el)
			return {
				text: el.textContent ?? '',
				height: el.getBoundingClientRect().height,
				radius: s.borderTopLeftRadius,
				mono: /mono|Menlo|Consolas/i.test(s.fontFamily),
			}
		}),
	)
	for (const look of looks) {
		expect(look.height).toBe(18)
		expect(look.radius).toBe('2px')
		expect(look.mono).toBe(/[a-z0-9]/i.test(look.text))
	}
	await page.getByRole('combobox', { name: 'Search commands' }).focus()
	await page.keyboard.press('ControlOrMeta+Shift+B')
	await expect(page.locator('[data-readout="ran"]')).toHaveText('billing')
	expect(errors).toEqual([])
})

test('destructive: the row reads in the danger colour, dimmer until highlighted, and carries data-destructive', async ({
	page,
}) => {
	const errors = await open(page, 'destructive')
	const rename = page.getByRole('option', { name: 'Rename' })
	const remove = page.getByRole('option', { name: 'Delete project' })
	await expect(remove).toHaveAttribute('data-destructive', '')
	await expect(rename).not.toHaveAttribute('data-destructive')
	const color = (row: typeof remove) =>
		row.evaluate((el) => getComputedStyle(el).color)
	const input = page.getByRole('combobox', { name: 'Search actions' })
	await input.focus()
	// The first row is lit; the destructive one is idle.
	await expect(rename).toHaveAttribute('data-highlighted', '')
	const idle = await color(remove)
	const plain = await color(rename)
	expect(idle).not.toBe(plain)
	await input.press('ArrowDown')
	await expect(remove).toHaveAttribute('data-highlighted', '')
	await settle(remove)
	expect(await color(remove)).not.toBe(idle)
	// The glyph follows the label's colour.
	expect(
		await remove.locator('svg').evaluate((el) => getComputedStyle(el).color),
	).toBe(await color(remove))
	expect(errors).toEqual([])
})

test('pages: a command with items opens a page, Backspace goes back', async ({
	page,
}) => {
	const errors = await open(page, 'basic')
	const input = page.getByRole('combobox', { name: 'Search commands' })
	const theme = page.getByRole('option', { name: 'Change theme…' })
	await expect(theme.locator('svg')).toBeVisible()
	await input.focus()
	await theme.click()
	await expect(page.getByRole('option')).toHaveText(['Light', 'Dark'])
	await expect(input).toBeFocused()
	await input.press('Backspace')
	await expect(page.getByRole('option', { name: 'Calendar' })).toBeVisible()
	expect(errors).toEqual([])
})

test('the pointer runs a row and keeps the field focused; a pending action dims its row', async ({
	page,
}) => {
	const errors = await open(page, 'custom-rows')
	const input = page.getByRole('combobox', { name: 'Search actions' })
	await input.focus()
	const billing = page.getByRole('option', { name: 'Billing' })
	await billing.click()
	await expect(billing).toHaveAttribute('data-pending', '')
	await expect(page.locator('[data-readout="ran"]')).toHaveText('billing')
	await expect(billing).not.toHaveAttribute('data-pending', '')
	await expect(input).toBeFocused()
	await expect(
		page.getByRole('group', { name: 'Actions' }).getByRole('option'),
	).toHaveCount(4)
	expect(errors).toEqual([])
})

test('a long list scrolls to keep the highlighted row in view', async ({
	page,
}) => {
	const errors = await open(page, 'long-list')
	const input = page.getByRole('combobox', { name: 'Search files' })
	const list = page.getByRole('listbox')
	const box = await list.boundingBox()
	expect(box!.height).toBeLessThanOrEqual(301)
	await input.focus()
	for (let i = 0; i < 29; i++) await input.press('ArrowDown')
	await expect
		.poll(() => highlighted(page, 'Search files'))
		.toBe('Open file 30')
	await expect(
		page.getByRole('option', { name: 'Open file 30' }),
	).toBeInViewport()
	// The rows scroll in Glaze's ScrollArea: its viewport moved, with no
	// platform scrollbar, and its thumb shows under the pointer.
	const viewport = list.locator('[data-slot="scroll-area-viewport"]')
	expect(await viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
	expect(
		await viewport.evaluate((el) => getComputedStyle(el).scrollbarWidth),
	).toBe('none')
	await list.hover()
	await expect(
		list.locator('[data-slot="scroll-area-scrollbar"]'),
	).toHaveAttribute('data-visible')
	expect(errors).toEqual([])
})

test('a new query scrolls the highlighted row into view: the new results start at the top', async ({
	page,
}) => {
	const errors = await open(page, 'long-grouped-list')
	const input = page.getByRole('combobox', { name: 'Search pages' })
	const viewport = page
		.getByRole('listbox')
		.locator('[data-slot="scroll-area-viewport"]')
	await input.focus()
	// Each key highlights the first result, a row that sat deep in the rows
	// before it ("c": Card; "ch": Charts). UI SDK reveals it among those old
	// rows; the new results still overflow the list.
	await input.pressSequentially('chart', { delay: 50 })
	const first = page.getByRole('option').first()
	await expect(first).toHaveText('Charts')
	await expect.poll(() => highlighted(page, 'Search pages')).toBe('Charts')
	expect(
		await viewport.evaluate((el) => el.scrollHeight > el.clientHeight),
	).toBe(true)
	await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBe(0)
	await expect(first).toBeInViewport({ ratio: 1 })
	// Arrows still keep the highlighted row in view in the new results.
	const rows = page.getByRole('option')
	const count = await rows.count()
	for (let i = 1; i < count; i++) await input.press('ArrowDown')
	await expect(rows.last()).toBeInViewport({ ratio: 1 })
	expect(errors).toEqual([])
})

test('a long list adds no tab stop: Tab from the field leaves the command in one press', async ({
	page,
}) => {
	const errors = await open(page, 'long-list')
	const input = page.getByRole('combobox', { name: 'Search files' })
	await input.focus()
	await input.press('Tab')
	expect(
		await page.evaluate(
			() => !!document.activeElement?.closest('[data-slot^="command"]'),
		),
	).toBe(false)
	expect(errors).toEqual([])
})

test('controlled: the query and highlight follow the app; the controller runs', async ({
	page,
}) => {
	const errors = await open(page, 'controlled')
	await page.getByRole('button', { name: 'Type “bil”' }).click()
	const input = page.getByRole('combobox', { name: 'Search commands' })
	await expect(input).toHaveValue('bil')
	await expect(page.getByRole('option')).toHaveCount(1)
	await page.getByRole('button', { name: 'Run highlighted' }).click()
	await expect(page.locator('[data-readout="state"]')).toHaveText(
		'bil|billing|billing',
	)
	expect(errors).toEqual([])
})

test('composed from the layers: the same roles, filter, highlight and run as the pre-bound command', async ({
	page,
}) => {
	const errors = await open(page, 'composed-from-the-layers')
	for (const name of ['Composed actions', 'Pre-bound actions']) {
		const input = page.getByRole('combobox', { name })
		const list = page.locator(`#${await input.getAttribute('aria-controls')}`)
		await expect(list).toHaveRole('listbox')
		await input.fill('dup')
		await expect(list.getByRole('option')).toHaveText(['Duplicate'])
		await expect(list.getByRole('option').locator('mark')).toHaveText('Dup')
		await expect.poll(() => highlighted(page, name)).toBe('Duplicate')
		// The list's sliding surface fills the highlighted row.
		const surface = list.locator('[data-slot="fluid-hover-highlight"]').last()
		const row = list.getByRole('option')
		await expect
			.poll(async () => {
				if ((await surface.count()) === 0) return false
				const [a, b] = [
					(await surface.boundingBox())!,
					(await row.boundingBox())!,
				]
				const fill = await surface.evaluate(
					(node) => getComputedStyle(node).backgroundColor,
				)
				return Math.abs(a.y - b.y) < 1 && fill !== 'rgba(0, 0, 0, 0)'
			})
			.toBe(true)
		await input.fill('zzz')
		await expect(list.getByRole('option')).toHaveCount(0)
	}
	expect(errors).toEqual([])
})

test('leak: an unmounted command leaves no detached parts', async ({
	page,
}) => {
	await openStory(page, 'fluid-command--custom-rows')
	await skipOnDevServer(page)
	const input = page.getByRole('combobox', { name: 'Search actions' })
	await input.fill('pro')
	await input.press('Enter')
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot^="command"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[data-slot^="command"]'), {
			intervals: [100, 250, 500, 1000],
		})
		.toBe(0)
})

test('a row with a description: muted after the label at its size, and the search matches it', async ({
	page,
}) => {
	const errors = await open(page, 'tabs-and-footer')
	const inbox = page.getByRole('option', { name: /Inbox/ })
	await expect(inbox).toHaveAccessibleName('Inbox 3 unread')
	const look = await inbox.evaluate((row) => {
		const description = [...row.querySelectorAll('span')].find(
			(span) => span.textContent === '3 unread',
		)!
		const label = [...row.querySelectorAll('span')].find(
			(span) => span.textContent === 'Inbox',
		)!
		const d = getComputedStyle(description)
		const l = getComputedStyle(label)
		return {
			sameSize: d.fontSize === l.fontSize,
			color: d.color,
			after:
				description.getBoundingClientRect().left >
				label.getBoundingClientRect().right,
		}
	})
	expect(look).toEqual({
		sameSize: true,
		color: 'rgb(115, 115, 115)',
		after: true,
	})
	await page.getByRole('combobox', { name: 'Search commands' }).fill('unread')
	await expect(page.getByRole('option')).toHaveText(['Inbox3 unread'])
	expect(errors).toEqual([])
})

test('tabs under the field: compact, ← → in the field switch them, a click keeps focus in the field; the footer names Enter', async ({
	page,
}) => {
	const errors = await open(page, 'tabs-and-footer')
	const field = page.getByRole('combobox', { name: 'Search commands' })
	const tablist = page.getByRole('tablist', { name: 'Filter results' })
	const footer = page.locator('[data-command-bar] ~ * ~ div').last()
	const selected = () => tablist.getByRole('tab', { selected: true })
	await expect(selected()).toHaveAccessibleName('All')
	expect(
		await tablist.getByRole('tab', { name: 'Actions' }).evaluate((tab) => {
			const label = getComputedStyle(tab.querySelector('span')!)
			return `${label.fontSize}/${label.lineHeight}`
		}),
	).toBe('12px/18px')
	await expect(footer).toContainText('Select')
	await expect(footer).toContainText('Tabs')
	await expect(footer).toContainText('New file')

	await field.focus()
	await field.press('ArrowRight')
	await expect(selected()).toHaveAccessibleName('Actions')
	await expect(page.getByRole('option', { name: /Inbox/ })).toHaveCount(0)
	await expect(field).toBeFocused()
	await field.press('ArrowLeft')
	await field.press('ArrowLeft')
	await expect(selected()).toHaveAccessibleName('Go to')
	// An action names Enter; the arrows move it.
	await expect(footer).toContainText('Go to Inbox')
	await field.press('ArrowDown')
	await expect(footer).toContainText('Go to Calendar')
	// Shift+← keeps its editing meaning.
	await field.press('Shift+ArrowLeft')
	await expect(selected()).toHaveAccessibleName('Go to')

	await tablist.getByRole('tab', { name: 'All' }).click()
	await expect(selected()).toHaveAccessibleName('All')
	await expect(field).toBeFocused()
	// A click on the tab already selected hands focus back too: typing searches.
	await tablist.getByRole('tab', { name: 'All' }).click()
	await expect(field).toBeFocused()
	await page.keyboard.type('inb')
	await expect(field).toHaveValue('inb')
	await field.fill('zzz')
	await expect(footer).not.toContainText('↩')
	expect(errors).toEqual([])
})

test('in a dialog the footer adds Close Esc; its hairline shows while the list can still scroll down', async ({
	page,
}) => {
	const errors = await open(page, 'in-dialog')
	const dialog = page.getByRole('dialog', { name: 'Command menu' })
	const field = dialog.getByRole('combobox', { name: 'Search files' })
	const footer = dialog.locator('[data-slot="command-list"] ~ div').last()
	const line = () =>
		footer.evaluate((el) => getComputedStyle(el).borderTopColor)
	await expect(footer).toContainText('Select')
	await expect(footer).toContainText('CloseEsc')
	await expect(footer).toContainText('Open file 1')
	// Rows go on below: the hairline stands.
	await expect.poll(line).not.toBe('rgba(0, 0, 0, 0)')
	// At the end it goes; the strip keeps its pixel, so nothing moves.
	const top = await footer.evaluate((el) => (el as HTMLElement).offsetTop)
	await field.focus()
	for (let i = 0; i < 29; i++) await field.press('ArrowDown')
	await expect(footer).toContainText('Open file 30')
	await expect.poll(line).toBe('rgba(0, 0, 0, 0)')
	expect(await footer.evaluate((el) => (el as HTMLElement).offsetTop)).toBe(top)
	// The hint is true: Escape closes the dialog.
	await field.press('Escape')
	await expect(dialog).toHaveCount(0)
	expect(errors).toEqual([])
})

test('outside a dialog the footer names no Close; its hairline follows whether rows go on below', async ({
	page,
}) => {
	const errors = await open(page, 'tabs-and-footer')
	const footer = page.locator('[data-slot="command-list"] ~ div').last()
	await expect(footer).toContainText('Select')
	await expect(footer).not.toContainText('Close')
	const field = page.getByRole('combobox', { name: 'Search commands' })
	const line = () =>
		footer.evaluate((el) => getComputedStyle(el).borderTopColor)
	// One row fits: nothing below, no line.
	await field.fill('inbox')
	await expect(page.getByRole('option')).toHaveCount(1)
	await expect.poll(line).toBe('rgba(0, 0, 0, 0)')
	expect(errors).toEqual([])
})

test('header rows: the last row under the field draws the hairline; a filter bar holds compact controls', async ({
	page,
}) => {
	const errors = await open(page, 'filters')
	const field = page.getByRole('combobox', { name: 'Search commands' })
	const lines = await field.evaluate((input) => {
		const row = input.parentElement!
		const bar = row.nextElementSibling as HTMLElement
		return {
			bar: bar.hasAttribute('data-command-bar'),
			field: getComputedStyle(row).borderBottomWidth,
			below: getComputedStyle(bar).borderBottomWidth,
		}
	})
	expect(lines.bar).toBe(true)
	expect(lines.field).toBe('0px')
	expect(lines.below).toBe('1px')
	const trigger = page.getByRole('combobox', { name: 'Type' })
	expect((await trigger.boundingBox())!.height).toBe(28)
	await trigger.click()
	await page.getByRole('option', { name: 'Go to' }).click()
	await expect(page.getByRole('option', { name: /New file/ })).toHaveCount(0)
	await expect(page.getByRole('option', { name: /Inbox/ })).toHaveCount(1)
	expect(errors).toEqual([])
})
