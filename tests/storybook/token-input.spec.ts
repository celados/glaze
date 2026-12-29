import { expect, test, type Page } from '@playwright/test'

import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// The TokenInput on UI SDK (docs/ui-sdk-migration/components/token-input.md),
// Glaze's tags input: what a user and assistive technology observe, against
// UI SDK's contract. The naming scenario as data is in
// tests/conformance/token-input.contract.ts.

async function open(page: Page, id: string) {
	const errors = collectErrors(page)
	await openStory(page, `fluid-token-input--${id}`)
	return errors
}

const draft =
	'Ask [@Inès Moreau](mention:ines) about [@routes.ts](file:src/routes.ts)'
const token = (page: Page, editor: string, label: string) =>
	page
		.getByRole('textbox', { name: editor })
		.locator('[data-slot="token-input-token"]', { hasText: label })

/** Focuses the editor with the caret after its last text or token. */
async function caretAtEnd(page: Page, name: string) {
	const editor = page.getByRole('textbox', { name })
	await editor.focus()
	await editor.evaluate((el) => {
		const range = document.createRange()
		range.selectNodeContents(el)
		range.collapse(false)
		const selection = getSelection()!
		selection.removeAllRanges()
		selection.addRange(range)
	})
	return editor
}

test('a multi-line textbox holding text and tokens, each token a chip with its glyph', async ({
	page,
}) => {
	const errors = await open(page, 'default')
	const editor = page.getByRole('textbox', { name: 'Message' })
	await expect(editor).toHaveAttribute('aria-multiline', 'true')
	await expect(page.locator('[data-readout="value"]')).toHaveText(draft)
	const ines = token(page, 'Message', 'Inès Moreau')
	await expect(ines).toBeVisible()
	await expect(ines.locator('svg')).toHaveCount(2)
	await expect(
		ines.locator('[data-slot="token-input-token-remove"]'),
	).toBeVisible()
	expect(errors).toEqual([])
})

test('Backspace removes a token whole; typing keeps the tokens', async ({
	page,
}) => {
	const errors = await open(page, 'default')
	const editor = await caretAtEnd(page, 'Message')
	await editor.press('Backspace')
	await expect(page.locator('[data-readout="value"]')).toHaveText(
		'Ask [@Inès Moreau](mention:ines) about',
	)
	await expect(token(page, 'Message', 'routes.ts')).toHaveCount(0)
	await page.keyboard.type(' it')
	await expect(page.locator('[data-readout="value"]')).toHaveText(
		'Ask [@Inès Moreau](mention:ines) about it',
	)
	expect(errors).toEqual([])
})

test('a token’s remove glyph deletes it', async ({ page }) => {
	const errors = await open(page, 'default')
	await token(page, 'Message', 'Inès Moreau')
		.locator('[data-slot="token-input-token-remove"]')
		.click()
	await expect(token(page, 'Message', 'Inès Moreau')).toHaveCount(0)
	await expect(page.locator('[data-readout="value"]')).not.toContainText('Inès')
	expect(errors).toEqual([])
})

test('@ suggests people; choosing one inserts a token', async ({ page }) => {
	const errors = await open(page, 'empty')
	const editor = page.getByRole('textbox', { name: 'Message' })
	await expect(editor).toHaveAttribute('data-empty', '')
	await editor.click()
	await page.keyboard.type('Hi @ko')
	await page.getByRole('option', { name: 'Kofi Mensah' }).click()
	await expect(token(page, 'Message', 'Kofi Mensah')).toBeVisible()
	await expect(page.locator('[data-readout="value"]')).toContainText(
		'[@Kofi Mensah](mention:kofi)',
	)
	expect(errors).toEqual([])
})

test('tokenDeletion="select": the first Backspace selects the token, the second removes it', async ({
	page,
}) => {
	const errors = await open(page, 'select-before-delete')
	const editor = await caretAtEnd(page, 'Prompt')
	const routes = token(page, 'Prompt', 'routes.ts')
	await editor.press('Backspace')
	await expect(routes).toHaveAttribute('data-selected', '')
	await editor.press('Backspace')
	await expect(routes).toHaveCount(0)
	expect(errors).toEqual([])
})

test('read-only and disabled tokens keep their text and lose the remove glyph', async ({
	page,
}) => {
	const errors = await open(page, 'read-only-and-disabled')
	const readOnly = page.getByRole('textbox', { name: 'Read-only message' })
	await expect(readOnly).toHaveAttribute('aria-readonly', 'true')
	const disabled = page.getByRole('textbox', { name: 'Disabled message' })
	await expect(disabled).toHaveAttribute('aria-disabled', 'true')
	for (const name of ['Read-only message', 'Disabled message']) {
		await expect(token(page, name, 'routes.ts')).toBeVisible()
		await expect(
			page
				.getByRole('textbox', { name })
				.locator('[data-slot="token-input-token-remove"]'),
		).toHaveCount(2)
		for (const remove of await page
			.getByRole('textbox', { name })
			.locator('[data-slot="token-input-token-remove"]')
			.all())
			await expect(remove).toBeHidden()
	}
	await caretAtEnd(page, 'Read-only message')
	await readOnly.press('Backspace')
	await expect(token(page, 'Read-only message', 'routes.ts')).toBeVisible()
	expect(errors).toEqual([])
})

test('a Field label names the editor; the controller inserts a token and clears', async ({
	page,
}) => {
	const errors = await open(page, 'controller')
	const editor = page.getByRole('textbox', { name: 'Prompt' })
	await expect(editor).toBeVisible()
	await page.getByRole('button', { name: 'Attach README.md' }).click()
	await expect(token(page, 'Prompt', 'README.md')).toBeVisible()
	await page.getByRole('button', { name: 'Clear' }).click()
	await expect(token(page, 'Prompt', 'README.md')).toHaveCount(0)
	await expect(editor).toHaveAttribute('data-empty', '')
	expect(errors).toEqual([])
})

test('composed from the layers: the same textbox, tokens and deletion as the pre-bound token input', async ({
	page,
}) => {
	const errors = await open(page, 'composed-from-the-layers')
	for (const name of ['Composed tags', 'Pre-bound tags']) {
		const editor = page.getByRole('textbox', { name })
		await expect(editor).toHaveAttribute('aria-multiline', 'true')
		const tokens = editor.locator('[data-slot="token-input-token"]')
		const count = await tokens.count()
		expect(count).toBeGreaterThan(0)
		await caretAtEnd(page, name)
		await editor.press('Backspace')
		await expect(tokens).toHaveCount(count - 1)
	}
	expect(errors).toEqual([])
})

test('leak: an unmounted token input leaves no detached parts', async ({
	page,
}) => {
	await openStory(page, 'fluid-token-input--default')
	await skipOnDevServer(page)
	const editor = await caretAtEnd(page, 'Message')
	await editor.press('Backspace')
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot^="token-input"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[data-slot^="token-input"]'), {
			intervals: [100, 250, 500, 1000],
		})
		.toBe(0)
})
