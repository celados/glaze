import { expect, test, type Page } from '@playwright/test'

import { detachedElements, skipOnDevServer } from './leaks'
import { startFrames, stopFrames, waitGone, waitSettled } from './popup-frames'
import { collectErrors, openStory, switchStory } from './story'

// The Trigger Menu on UI SDK (docs/ui-sdk-migration/components/
// trigger-menu.md): what a user and assistive technology observe. Keyboard
// and ARIA scenarios as data are in tests/conformance/trigger-menu.contract.ts.

const content = '[data-slot="trigger-menu-content"]'

async function open(page: Page, id: string, globals = {}) {
	const errors = collectErrors(page)
	await openStory(page, `fluid-trigger-menu--${id}`, globals)
	return () => expect(errors).toEqual([])
}

const field = (page: Page, name = 'Message') =>
	page.getByRole('textbox', { name })

test('Mentions: @ opens the list at the caret, typing narrows it, Enter inserts and reports', async ({
	page,
}) => {
	const clean = await open(page, 'mentions')
	const input = field(page)
	await input.click()
	await page.keyboard.type('Hi @')
	const list = page.getByRole('listbox')
	await expect(list).toBeVisible()
	await expect(page.getByRole('option')).toHaveCount(5)
	await page.keyboard.type('ko')
	await expect(page.getByRole('option')).toHaveText(['Kofi Mensah'])
	await expect(
		page.getByRole('option', { name: 'Kofi Mensah' }),
	).toHaveAttribute('data-highlighted', '')
	await page.keyboard.press('Enter')
	await expect(input).toHaveValue('Hi @Kofi Mensah ')
	await expect(input).toBeFocused()
	await expect(page.locator('[data-readout="picked"]')).toHaveText('kofi')
	await waitGone(page, content)
	clean()
})

test('Mentions: the empty line keeps the popup open with no match; Escape dismisses and keeps the text', async ({
	page,
}) => {
	await open(page, 'mentions')
	const input = field(page)
	await input.click()
	await page.keyboard.type('@zz')
	const empty = page.locator('[data-slot="trigger-menu-empty"]')
	await expect(empty).toHaveText('No one found')
	await expect(empty).toBeVisible()
	await expect(page.getByRole('option')).toHaveCount(0)
	await page.keyboard.press('Escape')
	await waitGone(page, content)
	await expect(input).toHaveValue('@zz')
	await expect(input).toBeFocused()
})

test('rows: muted until highlighted; the arrows move the highlight while focus stays in the field', async ({
	page,
}) => {
	await open(page, 'mentions')
	await field(page).click()
	await page.keyboard.type('@')
	await waitSettled(page, content)
	const row = (name: string) => page.getByRole('option', { name })
	const ink = (name: string) =>
		row(name)
			.locator('span')
			.filter({ hasText: new RegExp(`^${name}$`) })
			.last()
			.evaluate((node) => getComputedStyle(node).color)
	await expect(row('Hollis Grant')).toHaveAttribute('data-highlighted', '')
	await page.keyboard.press('ArrowDown')
	await expect(row('Inès Moreau')).toHaveAttribute('data-highlighted', '')
	await expect(row('Hollis Grant')).not.toHaveAttribute('data-highlighted', '')
	await expect
		.poll(
			async () => (await ink('Inès Moreau')) !== (await ink('Hollis Grant')),
		)
		.toBe(true)
	// The highlight is Menu's one soft surface, sliding under the row the
	// arrows reach (focus stays in the field); the row draws no fill itself.
	const surface = page
		.locator(`${content} [data-slot="fluid-hover-highlight"]`)
		.last()
	await expect
		.poll(async () => {
			if ((await surface.count()) === 0) return false
			const a = (await surface.boundingBox())!
			const b = (await row('Inès Moreau').boundingBox())!
			return Math.abs(a.y - b.y) < 1 && Math.abs(a.height - b.height) < 1
		})
		.toBe(true)
	expect(
		await surface.evaluate((node) => getComputedStyle(node).backgroundColor),
	).not.toBe('rgba(0, 0, 0, 0)')
	expect(
		await row('Inès Moreau').evaluate(
			(node) => getComputedStyle(node).backgroundColor,
		),
	).toBe('rgba(0, 0, 0, 0)')
	await expect(field(page)).toBeFocused()
})

test('Triggers: @, / at the start only, and # loading its items', async ({
	page,
}) => {
	await open(page, 'triggers')
	const input = field(page)
	await input.click()
	await page.keyboard.type('/')
	await expect(page.getByRole('option')).toHaveText([
		'away',
		'remind',
		'search',
		'status',
	])
	await page.keyboard.press('Escape')
	await input.fill('')
	await page.keyboard.type(' /')
	await expect(page.getByRole('listbox')).toHaveCount(0)
	await input.fill('')
	await page.keyboard.type('#des')
	await expect(page.getByRole('option')).toHaveText([
		'design',
		'design-reviews',
	])
	await page.keyboard.press('Enter')
	await expect(input).toHaveValue('#design ')
})

test('Commands: the hint names what is left at the caret; Enter finishes with the arguments', async ({
	page,
}) => {
	const clean = await open(page, 'commands')
	const input = field(page)
	await input.click()
	await page.keyboard.type('/sta')
	await page.keyboard.press('Enter')
	await expect(input).toHaveValue('/status ')
	const hint = page.locator('[data-slot="trigger-menu-hint"]')
	await expect(hint).toHaveText('<status> [until]')
	await expect(hint).toHaveAttribute('aria-hidden', 'true')
	expect(
		await hint.evaluate((node) => getComputedStyle(node).pointerEvents),
	).toBe('none')
	await expect(page.getByRole('option')).toHaveText([
		'available',
		'busy',
		'away',
	])
	await page.keyboard.press('ArrowDown')
	await page.keyboard.press('Tab')
	await expect(input).toHaveValue('/status busy ')
	await expect(hint).toHaveText('[until]')
	// The optional argument's first suggestion is highlighted: Enter takes it.
	await page.keyboard.press('Enter')
	await expect(page.locator('[data-readout="picked"]')).toHaveText(
		'/status busy 30m',
	)
	clean()
})

test('Commands: an item that submits sends the form once inserted', async ({
	page,
}) => {
	await open(page, 'commands')
	await field(page).click()
	await page.keyboard.type('/away')
	await page.keyboard.press('Enter')
	await expect(page.locator('[data-readout="sent"]')).toHaveText('/away ')
})

test('Rows: glyph, label and description; a disabled row is highlighted but not chosen; groups are named', async ({
	page,
}) => {
	await open(page, 'rows')
	const input = field(page)
	await input.click()
	await page.keyboard.type('@')
	const hollis = page.getByRole('option', { name: 'Hollis Grant' })
	await expect(hollis).toHaveAccessibleDescription('Design lead')
	await expect(hollis).toHaveAttribute('data-has-icon', '')
	await expect(page.getByRole('group', { name: 'People' })).toBeVisible()
	await expect(page.getByRole('group', { name: 'Files' })).toBeVisible()
	const ines = page.getByRole('option', { name: 'Inès Moreau' })
	await expect(ines).toHaveAttribute('aria-disabled', 'true')
	await page.keyboard.press('ArrowDown')
	await expect(ines).toHaveAttribute('data-highlighted', '')
	await page.keyboard.press('Enter')
	await expect(input).toHaveValue('@')
	await page.keyboard.type('router')
	await expect(page.getByRole('option')).toHaveText(['routes.ts'])
	await page.getByRole('option', { name: 'routes.ts' }).click()
	await expect(input).toHaveValue('@routes.ts ')
	await expect(page.locator('[data-readout="picked"]')).toHaveText('routes')
	await expect(input).toBeFocused()
})

test('Loading: the empty line says it loads, the list is busy, then the results land', async ({
	page,
}) => {
	await open(page, 'loading')
	await field(page).click()
	await page.keyboard.type('#eng')
	const empty = page.locator('[data-slot="trigger-menu-empty"]')
	await expect(empty).toHaveText('Loading channels…')
	await expect(page.getByRole('option')).toHaveText(['engineering'])
	await page.keyboard.type('zz')
	await expect(empty).toHaveText('No channels match “engzz”')
})

test('SingleLine: an <input> is a combobox; nothing is highlighted until an arrow key', async ({
	page,
}) => {
	await open(page, 'single-line')
	const input = page.getByRole('combobox', { name: 'Task' })
	await input.click()
	await page.keyboard.type('@')
	await expect(input).toHaveAttribute('aria-expanded', 'true')
	await expect(page.locator('[data-highlighted]')).toHaveCount(0)
	await page.keyboard.press('ArrowDown')
	await expect(
		page.getByRole('option', { name: 'Hollis Grant' }),
	).toHaveAttribute('data-highlighted', '')
	await page.keyboard.press('Enter')
	await expect(input).toHaveValue('@Hollis Grant ')
})

test('Long: the popup is bounded by the room at the caret and scrolls', async ({
	page,
}) => {
	await page.setViewportSize({ width: 800, height: 420 })
	await open(page, 'long')
	await field(page).click()
	await page.keyboard.type('@')
	await waitSettled(page, content)
	const popup = page.locator(content)
	const { top, bottom, height } = await popup.evaluate((node) => {
		const r = node.getBoundingClientRect()
		return { top: r.top, bottom: r.bottom, height: r.height }
	})
	expect(top).toBeGreaterThanOrEqual(0)
	expect(bottom).toBeLessThanOrEqual(420)
	expect(height).toBeLessThanOrEqual(300)
	const viewport = popup.locator('[data-slot="scroll-area-viewport"]')
	expect(
		await viewport.evaluate(
			(node) => node.scrollHeight > node.clientHeight + 1,
		),
	).toBe(true)
	await page.keyboard.press('ArrowUp')
	await expect(page.getByRole('option', { name: 'Person 40' })).toHaveAttribute(
		'data-highlighted',
		'',
	)
	await expect(page.getByRole('option', { name: 'Person 40' })).toBeInViewport()
})

test('motion: the popup unfolds on the spring and leaves on the exit tween through painted frames', async ({
	page,
}) => {
	await open(page, 'mentions', { tempo: '5' })
	await field(page).click()
	await startFrames(page, content)
	await page.keyboard.type('@')
	await waitSettled(page, content)
	await page.keyboard.press('Escape')
	await waitGone(page, content)
	const { frames } = await stopFrames(page)
	const shown = frames.filter((f) => f.present)
	const enter = shown.filter((f) => !f.ending)
	const exit = shown.filter((f) => f.ending)
	const moving = (list: typeof frames) =>
		list.filter((f) => f.opacity > 0.05 && f.opacity < 0.95)
	// Without the enter or the exit transition, no frame is in motion.
	expect(moving(enter).length).toBeGreaterThanOrEqual(3)
	expect(moving(exit).length).toBeGreaterThanOrEqual(3)
	for (let i = 1; i < exit.length; i++)
		expect(exit[i]!.opacity).toBeLessThanOrEqual(exit[i - 1]!.opacity)
	expect(frames.at(-1)!.present).toBe(false)
})

test('Controlled: the page owns open; Escape closes and ctrl+j reopens the match', async ({
	page,
}) => {
	await open(page, 'controlled')
	const input = field(page)
	await input.click()
	await page.keyboard.type('@k')
	await expect(page.getByRole('listbox')).toBeVisible()
	await expect(page.locator('[data-readout="log"]')).toHaveText(
		'open (input-change)',
	)
	await page.keyboard.press('Escape')
	await expect(page.getByRole('listbox')).toHaveCount(0)
	await expect(page.locator('[data-readout="log"]')).toHaveText(
		'closed (escape-key)',
	)
	await page.keyboard.press('Control+KeyJ')
	await expect(page.getByRole('listbox')).toBeVisible()
	await expect(page.locator('[data-readout="log"]')).toHaveText(
		'open (shortcut)',
	)
})

test('Controller: open() types the trigger; insert() writes at the caret', async ({
	page,
}) => {
	await open(page, 'controller')
	await page.getByRole('button', { name: 'Mention' }).click()
	await expect(field(page)).toHaveValue('@')
	await expect(page.getByRole('listbox')).toBeVisible()
	await page.keyboard.press('Escape')
	await page.getByRole('button', { name: 'Wave' }).click()
	await expect(field(page)).toHaveValue(/👋/)
})

test('NativeProps: id, data-*, class, style and handlers land on the popup', async ({
	page,
}) => {
	await open(page, 'native-props')
	await field(page).click()
	await page.keyboard.type('@')
	const popup = page.getByTestId('native-content')
	await expect(popup).toHaveAttribute('id', 'native-trigger-menu')
	await expect(popup).toHaveAttribute('data-slot', 'trigger-menu-content')
	await expect(popup).toHaveClass(/app-popup/)
	await waitSettled(page, content)
	expect((await popup.boundingBox())!.width).toBeGreaterThanOrEqual(240)
	await page.getByRole('option', { name: 'Kofi Mensah' }).hover()
	await expect(page.locator('[data-readout="moves"]')).toHaveText('moved')
})

test('the status is polite and heard, not seen', async ({ page }) => {
	await open(page, 'mentions')
	const status = page.locator('[data-slot="trigger-menu-status"]')
	await expect(status).toHaveAttribute('role', 'status')
	const box = await status.evaluate((node) => {
		const r = node.getBoundingClientRect()
		return [r.width, r.height]
	})
	expect(box[0]).toBeLessThanOrEqual(1)
	expect(box[1]).toBeLessThanOrEqual(1)
	await field(page).click()
	await page.keyboard.type('@')
	await expect(status).toContainText(/5/)
})

test('composed from the layers: the same roles, insertion and look as the pre-bound one', async ({
	page,
}) => {
	const clean = await open(page, 'composed-from-the-layers')
	const looks: string[] = []
	for (const name of ['Composed message', 'Pre-bound message']) {
		const input = field(page, name)
		await input.click()
		await page.keyboard.type('@ine')
		await expect(page.getByRole('option')).toHaveText(['Inès Moreau'])
		await waitSettled(page, content)
		looks.push(
			await page.locator(content).evaluate((node) => {
				const s = getComputedStyle(node)
				return `${s.borderTopLeftRadius} ${s.boxShadow !== 'none'} ${s.maxHeight}`
			}),
		)
		await page.keyboard.press('Enter')
		await expect(input).toHaveValue('@Inès Moreau ')
		await waitGone(page, content)
	}
	expect(looks[0]).toBe(looks[1])
	clean()
})

test('unmounting leaves no trigger menu nodes behind', async ({ page }) => {
	await openStory(page, 'fluid-trigger-menu--mentions')
	await skipOnDevServer(page)
	await field(page).click()
	await page.keyboard.type('@h')
	await page.keyboard.press('Enter')
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot^="trigger-menu"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[data-slot^="trigger-menu"]'), {
			intervals: [100, 250, 500, 1000],
		})
		.toBe(0)
})
