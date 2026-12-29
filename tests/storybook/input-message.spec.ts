import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { isAllowed } from '../diagnostics/allowlist'
import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { waitGone, waitSettled } from './popup-frames'
import { collectErrors, openStory, switchStory } from './story'

// InputMessage (docs/fluid-port/input-message.md) on UI SDK's Textarea,
// FileInput and Collapsible: sending, growth, suggestions, history,
// attachments, the queue and Stop, disabled, and the composed story.

const story = (name: string) => `fluid-input-message--${name}`

async function open(page: Page, name: string, args?: Record<string, boolean>) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	// UI SDK's own dev warnings (a reason reported with an event its vocabulary
	// does not list, `open` with `defaultOpen`, ...).
	const sdk: string[] = []
	page.on('console', (message) => {
		if (message.text().startsWith('[ui-sdk]')) sdk.push(message.text())
	})
	await openStory(page, story(name), {}, args)
	return () => {
		expect(errors).toEqual([])
		expect(findings.filter((finding) => !isAllowed(finding))).toEqual([])
		expect(sdk).toEqual([])
	}
}

const readout = (page: Page, name: string) =>
	page.locator(`[data-readout="${name}"]`)
const field = (scope: Page | Locator) =>
	scope.getByRole('textbox', { name: 'Message' })
const height = (locator: Locator) =>
	locator.evaluate((node) => node.getBoundingClientRect().height)

test.describe('InputMessage', () => {
	test('typing enables send, Enter sends and clears, Shift+Enter breaks the line', async ({
		page,
	}) => {
		const done = await open(page, 'basic')
		const send = page.getByRole('button', { name: 'Send' })
		await expect(send).toBeDisabled()
		await field(page).fill('Hello')
		await expect(send).toBeEnabled()
		await field(page).press('Enter')
		await expect(readout(page, 'sent')).toHaveText('Hello')
		await expect(readout(page, 'reason')).toHaveText('submit-key')
		await expect(field(page)).toHaveValue('')
		await expect(send).toBeDisabled()
		await field(page).pressSequentially('a')
		await field(page).press('Shift+Enter')
		await field(page).pressSequentially('b')
		await expect(field(page)).toHaveValue('a\nb')
		await send.click()
		await expect(readout(page, 'sent')).toHaveText('a\nb')
		await expect(readout(page, 'reason')).toHaveText('send-press')
		await expect(readout(page, 'value')).toHaveText('empty')
		done()
	})

	test('a canceled onSend keeps the draft; the field holds focus on a card press', async ({
		page,
	}) => {
		const done = await open(page, 'uncontrolled')
		await expect(field(page)).toHaveValue('Keep this draft')
		await page.getByRole('button', { name: 'Send' }).click()
		await expect(readout(page, 'sent')).toHaveText('Keep this draft')
		await expect(field(page)).toHaveValue('Keep this draft')
		await field(page).fill('Gone')
		await field(page).press('Enter')
		await expect(field(page)).toHaveValue('')
		// Click-to-focus: a press on the card's empty area focuses the field.
		await field(page).blur()
		const card = page.locator('[data-edge], [data-disabled]').first()
		const box = (await page
			.getByRole('button', { name: 'Send' })
			.boundingBox())!
		await page.mouse.click(box.x - 40, box.y + box.height / 2)
		await expect(field(page)).toBeFocused()
		await expect(card).toHaveAttribute('data-edge', 'focus')
		done()
	})

	test('the textarea grows with its lines up to maxRows and then scrolls', async ({
		page,
	}) => {
		const done = await open(page, 'rows')
		const box = field(page)
		const start = await height(box)
		await box.fill('1\n2\n3')
		expect(await height(box)).toBeCloseTo(start, 0)
		await box.fill('1\n2\n3\n4\n5')
		const five = await height(box)
		expect(five).toBeGreaterThan(start + 30)
		await box.fill('1\n2\n3\n4\n5\n6\n7\n8')
		await expect.poll(() => height(box)).toBeCloseTo(five, 0)
		expect(
			await box.evaluate((node) => node.scrollHeight > node.clientHeight),
		).toBe(true)
		done()
	})

	test('the ghost placeholder shows a Tab keycap and Tab fills it without sending', async ({
		page,
	}) => {
		const done = await open(page, 'suggestions')
		await expect(page.getByText('Tab', { exact: true })).toBeVisible()
		await field(page).focus()
		await page.keyboard.press('Tab')
		await expect(field(page)).toHaveValue(
			'Why is every other input box so stiff?',
		)
		await expect(field(page)).toBeFocused()
		done()
	})

	test('suggested prompts: arrows move a highlight, focus stays, Enter fills', async ({
		page,
	}) => {
		const done = await open(page, 'suggestions')
		const list = page.getByRole('listbox', { name: 'Suggested prompts' })
		await expect(list).toBeVisible()
		await field(page).focus()
		await page.keyboard.press('ArrowDown')
		const first = list.getByRole('option').first()
		await expect(first).toHaveAttribute('aria-selected', 'true')
		await expect(field(page)).toBeFocused()
		await expect(field(page)).toHaveAttribute(
			'aria-activedescendant',
			(await first.getAttribute('id'))!,
		)
		await page.keyboard.press('ArrowDown')
		await expect(list.getByRole('option').nth(1)).toHaveAttribute(
			'aria-selected',
			'true',
		)
		await page.keyboard.press('ArrowUp')
		await page.keyboard.press('ArrowUp')
		await expect(field(page)).not.toHaveAttribute('aria-activedescendant')
		await page.keyboard.press('ArrowDown')
		await page.keyboard.press('Enter')
		await expect(field(page)).toHaveValue('What is Fluid Functionalism about?')
		// Typing collapses the list; its panel leaves after the exit.
		await expect(list).toBeHidden()
		await field(page).fill('')
		await expect(list).toBeVisible()
		await list.getByRole('option').nth(2).click()
		await expect(field(page)).toHaveValue(
			'Install the InputMessage component in my project',
		)
		done()
	})

	test('a removed suggestion cannot be accepted by its previous position', async ({
		page,
	}) => {
		const done = await open(page, 'suggestions', { refresh: true })
		const list = page.getByRole('listbox', { name: 'Suggested prompts' })
		await field(page).focus()
		for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown')
		await expect(list.getByRole('option').nth(2)).toHaveAttribute(
			'aria-selected',
			'true',
		)

		await page.getByRole('button', { name: 'Show one suggestion' }).click()
		await expect(list.getByRole('option')).toHaveCount(1)
		await expect(field(page)).toBeFocused()
		await expect(field(page)).not.toHaveAttribute('aria-activedescendant')
		await page.keyboard.press('Enter')
		await expect(field(page)).toHaveValue('')
		await page.keyboard.press('ArrowDown')
		await page.keyboard.press('Enter')
		await expect(field(page)).toHaveValue('What is Fluid Functionalism about?')
		done()
	})

	test('history: ArrowUp recalls the sent message, ArrowDown restores the draft', async ({
		page,
	}) => {
		const done = await open(page, 'history')
		await field(page).fill('draft')
		await field(page).press('ArrowUp')
		await expect(field(page)).toHaveValue('Second message')
		await field(page).press('ArrowUp')
		await expect(field(page)).toHaveValue('Make my input box feel less stiff')
		await field(page).press('ArrowDown')
		await field(page).press('ArrowDown')
		await expect(field(page)).toHaveValue('draft')
		await field(page).fill('Third')
		await field(page).press('Enter')
		await expect(readout(page, 'history')).toContainText('Third')
		await field(page).press('ArrowUp')
		await expect(field(page)).toHaveValue('Third')
		done()
	})

	test('attachments: the picker adds files, unaccepted and duplicate ones are dropped, a tile removes', async ({
		page,
	}) => {
		const done = await open(page, 'attachments')
		await expect(readout(page, 'files')).toHaveText(
			'micka.png, Receipt-2581-4039-8265.pdf',
		)
		const input = page.locator('input[type="file"]')
		await input.setInputFiles([
			{ name: 'a.png', mimeType: 'image/png', buffer: Buffer.alloc(4) },
			{ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.alloc(4) },
		])
		await expect(readout(page, 'files')).toHaveText(
			'micka.png, Receipt-2581-4039-8265.pdf, a.png',
		)
		await expect(readout(page, 'reason')).toHaveText('picker')
		// The remove badge shows on the tile's hover.
		const tiles = page.getByRole('list', { name: 'Attachments' })
		await expect(tiles.getByRole('listitem')).toHaveCount(3)
		await tiles.getByRole('img', { name: 'micka.png' }).hover()
		await page.getByRole('button', { name: 'Remove micka.png' }).click()
		await expect(readout(page, 'files')).toHaveText(
			'Receipt-2581-4039-8265.pdf, a.png',
		)
		await expect(readout(page, 'reason')).toHaveText('remove-press')
		// Files alone can be sent; the composer empties after.
		await page.getByRole('button', { name: 'Send' }).click()
		await expect(readout(page, 'sent')).toHaveText(
			'(no text) + Receipt-2581-4039-8265.pdf, a.png',
		)
		await expect(readout(page, 'files')).toHaveText('none')
		done()
	})

	test('a file drag rings the card and swaps the placeholder', async ({
		page,
	}) => {
		const done = await open(page, 'attachments')
		const card = page.locator('[data-slot="file-input-dropzone"]')
		await card.evaluate((node) => {
			const data = new DataTransfer()
			data.items.add(new File(['x'], 'x.png', { type: 'image/png' }))
			node.dispatchEvent(
				new DragEvent('dragover', {
					dataTransfer: data,
					bubbles: true,
					cancelable: true,
				}),
			)
		})
		await expect(card).toHaveAttribute('data-edge', 'drag')
		await expect(field(page)).toHaveAttribute(
			'placeholder',
			'Drop files here to add to chat',
		)
		await card.evaluate((node) =>
			node.dispatchEvent(new DragEvent('dragleave', { bubbles: true })),
		)
		await expect(card).not.toHaveAttribute('data-edge', 'drag')
		done()
	})

	test('the send button is Stop with an empty draft while streaming', async ({
		page,
	}) => {
		const done = await open(page, 'streaming')
		const stop = page.getByRole('button', { name: 'Stop' })
		await expect(stop).toBeEnabled()
		await stop.click()
		await expect(readout(page, 'status')).toHaveText('idle')
		await expect(page.getByRole('button', { name: 'Send' })).toBeDisabled()
		await field(page).fill('Next')
		await field(page).press('Enter')
		await expect(readout(page, 'status')).toHaveText('streaming')
		await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
		done()
	})

	test('submitted is busy, error holds the queue, and a cleared error or a finished reply releases it', async ({
		page,
	}) => {
		const done = await open(page, 'statuses')
		const status = (name: string) =>
			page.getByRole('button', { name, exact: true }).click()
		// `submitted` is busy: Stop with an empty draft, a draft queues.
		await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
		await field(page).fill('First')
		await field(page).press('Enter')
		await expect(readout(page, 'queue')).toHaveText('First')
		// An error is not busy, and the queue stays held.
		await status('error')
		await expect(page.getByRole('button', { name: 'Stop' })).toHaveCount(0)
		await expect(readout(page, 'sent')).toHaveText('none')
		await expect(readout(page, 'queue')).toHaveText('First')
		// Clearing it releases the head, with a counter id (no randomUUID).
		await status('ready')
		await expect(readout(page, 'sent')).toHaveText('First')
		await expect(readout(page, 'queue')).toHaveText('empty')
		await expect(readout(page, 'queued-ids')).toHaveText(
			/^q-[0-9a-z]+-[0-9a-z]+$/,
		)
		// A finished reply (busy to ready) releases too.
		await status('streaming')
		await field(page).fill('Second')
		await field(page).press('Enter')
		await expect(readout(page, 'queue')).toHaveText('Second')
		await status('ready')
		await expect(readout(page, 'sent')).toHaveText('First | Second')
		done()
	})

	test('an empty accept takes any file', async ({ page }) => {
		const done = await open(page, 'any-file')
		await field(page).focus()
		await field(page).evaluate((node) => {
			const data = new DataTransfer()
			data.items.add(new File(['x'], 'notes.txt', { type: 'text/plain' }))
			node.dispatchEvent(
				new ClipboardEvent('paste', {
					clipboardData: data,
					bubbles: true,
					cancelable: true,
				}),
			)
		})
		await expect(readout(page, 'files')).toHaveText('notes.txt')
		done()
	})

	test('the send glyph swap crossfades: neither glyph waits for the other', async ({
		page,
	}) => {
		const done = await open(page, 'streaming')
		const glyphs = page.locator(
			'button[aria-label="Stop"] [aria-hidden] > span',
		)
		await expect(glyphs).toHaveCount(2)
		const timing = await glyphs.evaluateAll((nodes) =>
			nodes.map((node) => {
				const style = getComputedStyle(node)
				return {
					shown: node.hasAttribute('data-shown'),
					delay: style.transitionDelay,
					opacity: style.opacity,
				}
			}),
		)
		const shown = timing.find((entry) => entry.shown)!
		const hidden = timing.find((entry) => !entry.shown)!
		expect(Number.parseFloat(shown.delay)).toBe(0)
		expect(Number.parseFloat(hidden.delay)).toBe(0)
		await expect
			.poll(() =>
				glyphs.evaluateAll((nodes) =>
					nodes.map((node) => getComputedStyle(node).opacity),
				),
			)
			.toEqual(timing.map((entry) => (entry.shown ? '1' : '0')))
		done()
	})

	test('streaming: Queue enqueues, rows edit, delete, move and reorder, and the head dispatches when the response ends', async ({
		page,
	}) => {
		const done = await open(page, 'queued-messages')
		const list = page.getByRole('list', { name: 'Queued messages' })
		const rows = list.getByRole('listitem')
		await expect(rows).toHaveCount(3)
		await expect(rows.first()).toHaveAccessibleName(
			'Queued message 1 of 3: Match these mockups',
		)
		// A draft while streaming queues.
		await field(page).fill('Fourth')
		await page.getByRole('button', { name: 'Queue message' }).click()
		await expect(readout(page, 'reason')).toHaveText('enqueue')
		await expect(rows).toHaveCount(4)
		await expect(field(page)).toHaveValue('')
		await expect(field(page)).toBeFocused()
		// Alt+ArrowDown moves the first row down.
		await rows.first().focus()
		await expect(rows.first()).toBeFocused()
		await page.keyboard.press('Alt+ArrowDown')
		await expect(readout(page, 'queue')).toHaveText(
			'Tighten the spacing | Match these mockups | Audit the color contrast across the dashboard and suggest accessible token values | Fourth',
		)
		await expect(readout(page, 'reason')).toHaveText('move-key')
		// Delete removes the focused row.
		await rows.last().focus()
		await page.keyboard.press('Delete')
		await expect(readout(page, 'reason')).toHaveText('remove-press')
		await expect(rows).toHaveCount(3)
		// A drag reorders: the last row dragged above the first, once the rows
		// have slid into their slots.
		await expect
			.poll(() =>
				rows.evaluateAll((nodes) =>
					nodes.every((node) => !(node as HTMLElement).style.translate),
				),
			)
			.toBe(true)
		const last = (await rows.nth(2).boundingBox())!
		const first = (await rows.nth(0).boundingBox())!
		await page.mouse.move(last.x + 40, last.y + last.height / 2)
		await page.mouse.down()
		await page.mouse.move(last.x + 40, last.y + last.height / 2 - 6, {
			steps: 2,
		})
		const dragged = list.locator('[data-dragging]')
		await expect(dragged).toHaveCount(1)
		await dragged.dispatchEvent('pointerup', {
			pointerId: 42,
			pointerType: 'touch',
		})
		await expect(dragged).toHaveCount(1)
		await page.mouse.move(first.x + 40, first.y - 8, { steps: 8 })
		await page.mouse.up()
		await expect(readout(page, 'reason')).toHaveText('drag')
		await expect(readout(page, 'queue')).toHaveText(/^Audit the color contrast/)
		// Enter edits: the row comes back into the field.
		await rows.nth(1).focus()
		await page.keyboard.press('Enter')
		await expect(readout(page, 'reason')).toHaveText('edit')
		await expect(field(page)).toHaveValue('Tighten the spacing')
		await expect(rows).toHaveCount(2)
		await field(page).fill('')
		// The response ends: the head is sent, the next stays queued.
		await page.getByRole('button', { name: 'End response' }).click()
		await expect(readout(page, 'reason')).toHaveText('dispatch')
		await expect(rows).toHaveCount(1)
		await expect(
			page.getByText('Message sent. 1 still queued.', { exact: true }),
		).toBeAttached()
		await expect(readout(page, 'status')).toHaveText('streaming')
		done()
	})

	test('attachments: a file pasted into the field is attached', async ({
		page,
	}) => {
		const done = await open(page, 'attachments')
		const before = await readout(page, 'files').textContent()
		await field(page).focus()
		await field(page).evaluate((node) => {
			const data = new DataTransfer()
			data.items.add(new File(['x'], 'pasted.png', { type: 'image/png' }))
			node.dispatchEvent(
				new ClipboardEvent('paste', {
					clipboardData: data,
					bubbles: true,
					cancelable: true,
				}),
			)
		})
		await expect(readout(page, 'files')).toHaveText(`${before}, pasted.png`)
		await expect(readout(page, 'reason')).toHaveText('paste')
		done()
	})

	test('steer: Cmd/Ctrl+Enter sends the draft into the reply, Enter still queues, a canceled steer keeps the draft', async ({
		page,
	}) => {
		const done = await open(page, 'steer')
		await field(page).fill('Use the dark theme')
		await field(page).press('ControlOrMeta+Enter')
		await expect(readout(page, 'reason')).toHaveText('steer')
		await expect(readout(page, 'sent')).toHaveText('Use the dark theme')
		await expect(field(page)).toHaveValue('')
		// Plain Enter still queues while streaming.
		await field(page).fill('Later')
		await field(page).press('Enter')
		await expect(readout(page, 'queue-reason')).toHaveText('enqueue')
		await expect(readout(page, 'queue')).toContainText('Later')
		// A canceled steer keeps the draft and sends nothing.
		await page.getByLabel('Cancel sends').check()
		await field(page).fill('Held back')
		await field(page).press('ControlOrMeta+Enter')
		await expect(field(page)).toHaveValue('Held back')
		await expect(readout(page, 'sent')).toHaveText('Use the dark theme')
		done()
	})

	test('steer: Cmd/Ctrl+Enter does nothing without steer or while idle', async ({
		page,
	}) => {
		// `streaming` has no steer: the shortcut sends nothing.
		const done = await open(page, 'streaming')
		await field(page).fill('Hello')
		await field(page).press('ControlOrMeta+Enter')
		await expect(field(page)).toHaveValue('Hello')
		done()
	})

	test('steer: a queued row sends now with its queuedId and leaves the queue; a canceled one stays', async ({
		page,
	}) => {
		const done = await open(page, 'steer')
		const list = page.getByRole('list', { name: 'Queued messages' })
		const rows = list.getByRole('listitem')
		await expect(rows).toHaveCount(2)
		const sendNow = (row: Locator) =>
			row.getByRole('button', { name: /^Send now/ })
		// A canceled steer changes nothing.
		await page.getByLabel('Cancel sends').check()
		await rows.first().hover()
		await sendNow(rows.first()).click()
		await expect(readout(page, 'reason')).toHaveText('steer')
		await expect(readout(page, 'queued-id')).toHaveText('q2')
		await expect(rows).toHaveCount(2)
		await expect(readout(page, 'sent')).toHaveText('none')
		await expect(readout(page, 'queue-reason')).toHaveText('none')
		// A committed one sends the row's message and removes it.
		await page.getByLabel('Cancel sends').uncheck()
		await sendNow(rows.first()).click()
		await expect(readout(page, 'sent')).toHaveText('Tighten the spacing')
		await expect(readout(page, 'queue-reason')).toHaveText('steer')
		await expect(rows).toHaveCount(1)
		await expect(readout(page, 'queue')).toHaveText(/^Audit the color contrast/)
		// The send button is unchanged.
		await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
		done()
	})

	test('steer: without the prop the rows have no Send now', async ({
		page,
	}) => {
		const done = await open(page, 'queued-messages')
		await expect(page.getByRole('button', { name: /Send now/ })).toHaveCount(0)
		done()
	})

	test('disabled: the textarea, send and drag-and-drop are off', async ({
		page,
	}) => {
		const done = await open(page, 'disabled')
		await expect(field(page)).toBeDisabled()
		await expect(page.getByRole('button', { name: 'Send' })).toBeDisabled()
		const card = page.locator('[aria-disabled="true"]')
		await expect(card).toHaveAttribute('data-disabled', '')
		expect(await card.evaluate((node) => getComputedStyle(node).opacity)).toBe(
			'0.5',
		)
		done()
	})

	test('the playground args switch slots, rows and the queue wiring', async ({
		page,
	}) => {
		await openStory(
			page,
			story('playground'),
			{},
			{ leftSlot: false, rightSlot: true, status: 'streaming' },
		)
		await expect(
			page.getByRole('button', { name: 'Attach files' }),
		).toHaveCount(0)
		await expect(page.getByRole('button', { name: /Sonnet/ })).toBeVisible()
		await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
	})

	test('composed from the layers: both composers send on Enter and empty', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['composed', 'bound']) {
			const scope = page.getByTestId(name)
			await field(scope).fill(`via ${name}`)
			await field(scope).press('Enter')
			await expect(readout(page, name)).toHaveText(`via ${name}`)
			await expect(field(scope)).toHaveValue('')
		}
		done()
	})

	test('leaves no detached composer behind', async ({ page }) => {
		await openStory(page, story('queued-messages'))
		await skipOnDevServer(page)
		await field(page).fill('x')
		await page.getByRole('button', { name: 'Queue message' }).click()
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="textarea"]'),
			)
			await switchStory(page, story('queued-messages'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="textarea"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="textarea"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot="textarea"]'))
			.toBe(0)
	})
	// Mentions: `triggers` makes the field UI SDK's token editor with the trigger
	// menu at the caret (stories/fluid/input-message-cases.tsx).
	const menu = '[data-slot="trigger-menu-content"]'
	const tokenField = (scope: Page | Locator) =>
		scope.getByRole('textbox', { name: 'Message' })
	const chip = (scope: Page | Locator, label: string) =>
		scope.locator('[data-slot="token-input-token"]', { hasText: label })

	test('@ opens the menu at the caret, typing filters, Enter inserts a token and does not send', async ({
		page,
	}) => {
		const done = await open(page, 'mentions')
		const input = tokenField(page)
		await expect(input).toHaveAttribute('aria-multiline', 'true')
		await input.click()
		await page.keyboard.type('Check @')
		await waitSettled(page, menu)
		await expect(page.getByRole('option')).toHaveCount(9)
		await expect(page.getByRole('option', { name: 'tokyo-1' })).toBeVisible()
		// The menu sits at the caret, below or above the composer's text line.
		const caret = await input.evaluate(() => {
			const range = getSelection()!.getRangeAt(0).getBoundingClientRect()
			return { x: range.x, y: range.y }
		})
		const popup = (await page.locator(menu).boundingBox())!
		expect(Math.abs(popup.x - caret.x)).toBeLessThan(40)
		await page.keyboard.type('frank')
		await expect(page.getByRole('option')).toHaveText(['frankfurt-1'])
		await page.keyboard.press('Enter')
		await waitGone(page, menu)
		await expect(chip(page, '@frankfurt-1')).toBeVisible()
		await expect(readout(page, 'sent')).toHaveText('none')
		await expect(readout(page, 'value')).toHaveText('Check @frankfurt-1')
		await expect(input).toBeFocused()
		// The chip is followed by a space: typing on continues the prose.
		await page.keyboard.type('now')
		await expect(readout(page, 'value')).toHaveText('Check @frankfurt-1 now')
		done()
	})

	test('Escape closes the menu and keeps the text; Enter then sends text and tokens', async ({
		page,
	}) => {
		const done = await open(page, 'mentions')
		const input = tokenField(page)
		await input.click()
		await page.keyboard.type('Hi @tok')
		await waitSettled(page, menu)
		await page.keyboard.press('Escape')
		await waitGone(page, menu)
		await expect(readout(page, 'sent')).toHaveText('none')
		await expect(input).toContainText('Hi @tok')
		await page.keyboard.press('Enter')
		await expect(readout(page, 'sent')).toHaveText('Hi @tok')
		await expect(readout(page, 'reason')).toHaveText('submit-key')
		await expect(input).toHaveAttribute('data-empty', '')
		// With a token: text is the codec projection, tokens the structured value.
		await page.keyboard.type('Ping @wh')
		await page.getByRole('option', { name: 'whiteboard' }).click()
		await page.keyboard.type('now')
		await page.keyboard.press('Enter')
		await expect(readout(page, 'sent')).toHaveText('Ping @whiteboard now')
		await expect(readout(page, 'tokens')).toHaveText(
			'Ping {app:whiteboard} now',
		)
		await expect(readout(page, 'value')).toHaveText('empty')
		done()
	})

	test('while the menu is open the arrows move its highlight and Tab chooses; nothing sends', async ({
		page,
	}) => {
		const done = await open(page, 'mentions')
		const input = tokenField(page)
		await input.click()
		await page.keyboard.type('@')
		await waitSettled(page, menu)
		const first = page.getByRole('option').first()
		await expect(first).toHaveAttribute('data-highlighted', '')
		await page.keyboard.press('ArrowDown')
		await expect(page.getByRole('option').nth(1)).toHaveAttribute(
			'data-highlighted',
			'',
		)
		await page.keyboard.press('Tab')
		await waitGone(page, menu)
		await expect(chip(page, '@tokyo-2')).toBeVisible()
		await expect(readout(page, 'sent')).toHaveText('none')
		done()
	})

	test('Shift+Tab passes through an open menu; Tab inserts', async ({
		page,
	}) => {
		const done = await open(page, 'mentions')
		const input = tokenField(page)
		await input.click()
		await page.keyboard.type('@')
		await waitSettled(page, menu)
		await page.keyboard.press('Shift+Tab')
		await expect(input).not.toBeFocused()
		await expect(page.locator('[data-slot="token-input-token"]')).toHaveCount(0)
		done()
	})

	test('a group per kind: the row and the chip carry that kind’s glyph', async ({
		page,
	}) => {
		const done = await open(page, 'mentions')
		await tokenField(page).click()
		await page.keyboard.type('@kitchen')
		await waitSettled(page, menu)
		await expect(
			page.getByRole('option', { name: 'kitchen-display' }).locator('svg'),
		).toHaveCount(1)
		await page.keyboard.press('Enter')
		const kitchen = chip(page, '@kitchen-display')
		await expect(kitchen.locator('svg')).toHaveCount(1)
		done()
	})

	test('Backspace next to a token removes it whole; typing keeps the rest', async ({
		page,
	}) => {
		const done = await open(page, 'mentions')
		const input = tokenField(page)
		await input.click()
		await page.keyboard.type('A @edge')
		await page.keyboard.press('Enter')
		await expect(chip(page, '@edge')).toBeVisible()
		await page.keyboard.press('Backspace') // the space after the chip
		await page.keyboard.press('Backspace') // the chip, whole
		await expect(chip(page, '@edge')).toHaveCount(0)
		await expect(readout(page, 'value')).toHaveText('A')
		done()
	})

	test('the selected token takes the ring; a chip sits in the line without growing it', async ({
		page,
	}) => {
		const done = await open(page, 'mentions')
		const input = tokenField(page)
		await input.click()
		await page.keyboard.type('x')
		const plain = await height(input)
		await page.keyboard.type(' @edge')
		await page.keyboard.press('Enter')
		await expect(chip(page, '@edge')).toBeVisible()
		expect(Math.abs((await height(input)) - plain)).toBeLessThan(1)
		await input.evaluate((element) => {
			const token = element.querySelector('[data-slot="token-input-token"]')!
			const range = document.createRange()
			range.selectNode(token.parentElement ?? token)
			getSelection()!.removeAllRanges()
			getSelection()!.addRange(range)
		})
		await expect(chip(page, '@edge')).toHaveAttribute('data-selected', '')
		const ring = await chip(page, '@edge').evaluate(
			(node) => getComputedStyle(node).boxShadow,
		)
		expect(ring).not.toBe('none')
		done()
	})

	test('a # loader shows its line while it loads, then the regions', async ({
		page,
	}) => {
		const done = await open(page, 'mentions')
		await tokenField(page).click()
		await page.keyboard.type('#eu')
		await expect(page.getByText('Searching…')).toBeVisible()
		await expect(page.getByRole('option')).toHaveText(['eu-west', 'eu-central'])
		await page.keyboard.type('zz')
		await expect(page.getByText('No matches')).toBeVisible()
		done()
	})

	test('a composer without triggers keeps its textarea', async ({ page }) => {
		const done = await open(page, 'basic')
		await expect(page.locator('[data-slot="textarea"]')).toHaveCount(1)
		await expect(page.locator('[data-slot="token-input-editor"]')).toHaveCount(
			0,
		)
		done()
	})

	test('a queued message keeps its tokens through dispatch; editing restores them', async ({
		page,
	}) => {
		const done = await open(page, 'mentions-queue')
		const rows = page.getByRole('list', { name: 'Queued messages' })
		await expect(readout(page, 'queue')).toHaveText(
			'Restart @tokyo-1 and check @wall',
		)
		// A draft queues with its tokens.
		const input = tokenField(page)
		await input.click()
		await page.keyboard.type('Drain @edge')
		await page.keyboard.press('Enter') // chooses the candidate
		await page.keyboard.press('Enter') // queues the draft
		await expect(readout(page, 'queue')).toHaveText(
			'Restart @tokyo-1 and check @wall | Drain @edge',
		)
		await expect(rows.getByRole('listitem')).toHaveCount(2)
		// Editing pulls it back into the composer with its token.
		await rows.getByRole('listitem').nth(1).dblclick()
		await expect(chip(page, '@edge')).toBeVisible()
		await expect(readout(page, 'queue')).toHaveText(
			'Restart @tokyo-1 and check @wall',
		)
		await expect(input).toBeFocused()
		await page.keyboard.press('Enter')
		await expect(readout(page, 'queue')).toHaveText(
			'Restart @tokyo-1 and check @wall | Drain @edge',
		)
		// The response ends: the head dispatches with its structured tokens.
		await page.getByRole('button', { name: 'End response' }).click()
		await expect(readout(page, 'sent')).toHaveText(
			'Restart {node:tokyo-1} and check {app:wall}',
		)
		await expect(readout(page, 'reason')).toHaveText('queue-dispatch')
		// Steer: Send now sends the other one with its token.
		await rows.getByRole('button', { name: /Send now/ }).click()
		await expect(readout(page, 'sent')).toContainText('Drain {group:edge}')
		await expect(readout(page, 'reason')).toHaveText('steer')
		done()
	})

	test('ArrowUp on the first line recalls the previous message as plain text', async ({
		page,
	}) => {
		const done = await open(page, 'mentions-history')
		const input = tokenField(page)
		await input.click()
		await page.keyboard.press('ArrowUp')
		await expect(input).toContainText('Restart @tokyo-1 and check @wall')
		done()
	})
	test('label props and formatters localize rows, names and the announcement', async ({
		page,
	}) => {
		const done = await open(page, 'localized')
		await expect(
			page.getByRole('textbox', { name: 'Votre message' }),
		).toBeVisible()
		await expect(
			page.getByRole('list', { name: 'Pièces jointes' }),
		).toBeVisible()
		const rows = page.getByRole('list', { name: 'Messages en attente' })
		// A file-only message reads its count through attachmentCountLabel.
		await expect(
			rows.getByRole('listitem', {
				name: 'Message en attente 1 sur 2 : 2 pièces jointes',
			}),
		).toBeVisible()
		await expect(
			rows.getByRole('listitem', {
				name: 'Message en attente 2 sur 2 : Resserrer les marges',
			}),
		).toBeVisible()
		await expect(
			rows.getByRole('button', {
				name: 'Retirer le message : 2 pièces jointes',
			}),
		).toBeAttached()
		await expect(
			rows.getByRole('button', {
				name: 'Envoyer maintenant: Resserrer les marges',
			}),
		).toBeAttached()
		await expect(
			page.getByRole('listbox', { name: 'Suggestions' }),
		).toBeAttached()
		// The live region speaks the formatter when the head dispatches.
		await page.getByRole('button', { name: 'End response' }).click()
		await expect(
			page.locator('[role="status"][aria-live="polite"]'),
		).toHaveText('Message envoyé. 1 en attente.')
		done()
	})
})
