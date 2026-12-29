import { expect, test, type Page } from '@playwright/test'

import { collectErrors, openStory } from './story'

// Editable (patterns/blocks/editable) through
// stories/patterns/blocks/editable.stories.tsx: the scenarios of the deleted
// library Editable's spec (0b602f58^ tests/storybook/editable.spec.ts) on the
// new DOM, by role and name.

const story = (name: string) => `patterns-blocks-editable--${name}`
const readout = (page: Page) => page.locator('[data-readout="editable"]')
// The preview's text: visible, so never the hidden readout with the same text.
const shown = (page: Page, text: string) =>
	page.getByText(text, { exact: true }).filter({ visible: true })

test.describe('Editable', () => {
	test('focus edits, Enter saves, Escape restores, focus returns to the pencil', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, story('default'))
		const edit = page.getByRole('button', { name: 'Edit Workspace name' })
		const input = page.getByRole('textbox', { name: 'Workspace name' })
		await expect(shown(page, 'Design studio')).toBeVisible()
		await expect(edit).toBeVisible()
		await expect(input).toBeHidden()

		// Tab reaches the preview, which starts editing with the text selected.
		await page.keyboard.press('Tab')
		await expect(input).toBeFocused()
		await expect(input).toHaveValue('Design studio')
		expect(
			await input.evaluate(
				(el: HTMLInputElement) => el.selectionEnd! - el.selectionStart!,
			),
		).toBe('Design studio'.length)
		await expect(input).toHaveAccessibleDescription(
			'Enter saves, Escape restores.',
		)
		await expect(page.getByRole('button', { name: 'Save' })).toBeVisible()
		await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible()
		await expect(edit).toBeHidden()

		await input.fill('Research lab')
		await page.keyboard.press('Enter')
		await expect(readout(page)).toHaveText(
			'Research lab · saved 1 · cancelled 0',
		)
		await expect(input).toBeHidden()
		await expect(shown(page, 'Research lab')).toBeVisible()
		await expect(edit).toBeFocused()

		// The pencil edits; Escape puts the saved value back.
		await edit.click()
		await expect(input).toBeFocused()
		await input.fill('Scratch')
		await page.keyboard.press('Escape')
		await expect(readout(page)).toHaveText(
			'Research lab · saved 1 · cancelled 1',
		)
		await expect(shown(page, 'Research lab')).toBeVisible()
		await expect(edit).toBeFocused()
		await edit.click()
		await expect(input).toHaveValue('Research lab')
		await page.getByRole('button', { name: 'Cancel' }).click()
		await expect(readout(page)).toHaveText(
			'Research lab · saved 1 · cancelled 2',
		)
		await expect(edit).toBeFocused()

		// A press on the preview edits; the check saves.
		await shown(page, 'Research lab').click()
		await expect(input).toBeFocused()
		await input.fill('Studio')
		await page.getByRole('button', { name: 'Save' }).click()
		await expect(readout(page)).toHaveText('Studio · saved 2 · cancelled 2')
		await expect(edit).toBeFocused()

		// Leaving the field saves (`submitMode` both).
		await shown(page, 'Studio').click()
		await input.fill('Blurred')
		await page.mouse.click(900, 600)
		await expect(readout(page)).toHaveText('Blurred · saved 3 · cancelled 2')
		await expect(input).toBeHidden()
		expect(errors).toEqual([])
	})

	test('double-click activation ignores a single click; leaving cancels in submitMode enter', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, story('double-click'))
		const preview = shown(page, 'Glaze')
		const input = page.getByRole('textbox', { name: 'Project' })
		await preview.click()
		await expect(input).toBeHidden()
		await expect(preview).toBeVisible()
		// Not a tab stop: Tab reaches the pencil.
		await page.keyboard.press('Tab')
		await expect(
			page.getByRole('button', { name: 'Edit Project' }),
		).toBeFocused()
		await preview.dblclick()
		await expect(input).toBeFocused()
		await input.fill('Glazed')
		await page.mouse.click(900, 600)
		await expect(input).toBeHidden()
		await expect(preview).toBeVisible()
		await preview.dblclick()
		await input.fill('Glazed')
		await page.keyboard.press('Enter')
		await expect(shown(page, 'Glazed')).toBeVisible()
		expect(errors).toEqual([])
	})

	test('read-only never edits; disabled dims and is inert; an error describes', async ({
		page,
	}) => {
		await openStory(page, story('read-only'))
		await shown(page, 'ws_8f2c').click()
		await expect(
			page.getByRole('textbox', { name: 'Workspace ID' }),
		).toBeHidden()
		await expect(
			page.getByRole('button', { name: 'Edit Workspace ID' }),
		).toBeDisabled()
		await page.keyboard.press('Tab')
		await expect(page.locator(':focus')).toHaveCount(0)

		await openStory(page, story('disabled'))
		await expect(
			page.getByRole('button', { name: 'Edit Workspace name' }),
		).toBeDisabled()
		// The text sits in the preview, inside the box.
		const box = shown(page, 'Design studio').locator('xpath=../..')
		await expect(box).toHaveCSS('opacity', '0.5')
		await shown(page, 'Design studio').click()
		await expect(
			page.getByRole('textbox', {
				name: 'Workspace name',
				includeHidden: true,
			}),
		).toBeHidden()

		await openStory(page, story('invalid'))
		await expect(
			page.getByText('Use lowercase letters and dashes.'),
		).toBeVisible()
		await page.getByRole('button', { name: 'Edit Slug' }).click()
		const input = page.getByRole('textbox', { name: 'Slug' })
		await expect(input).toBeFocused()
		await expect(input).toHaveAttribute('aria-invalid', 'true')
		await expect(input).toHaveAccessibleDescription(
			/Use lowercase letters and dashes\./,
		)
	})

	test('placeholder shows one text at rest and another while editing', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, story('placeholder'))
		await expect(shown(page, 'Add a nickname')).toBeVisible()
		await shown(page, 'Add a nickname').click()
		await expect(
			page.getByRole('textbox', { name: 'Nickname' }),
		).toHaveAttribute('placeholder', 'Add a nickname')

		await openStory(page, story('two-state-placeholder'))
		await expect(shown(page, 'No name yet')).toBeVisible()
		await shown(page, 'No name yet').click()
		const input = page.getByRole('textbox', { name: 'Name' })
		await expect(input).toBeFocused()
		await expect(input).toHaveAttribute('placeholder', 'Type a name')
		await input.fill('Ada')
		await page.keyboard.press('Enter')
		await expect(readout(page)).toHaveText('Ada')
		await expect(shown(page, 'Ada')).toBeVisible()
		expect(errors).toEqual([])
	})

	test('controlled: the app starts the edit from outside and holds the value', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, story('controlled'))
		const input = page.getByRole('textbox', { name: 'Title' })
		await expect(readout(page)).toHaveText('Draft')
		await page.getByRole('button', { name: 'Edit from outside' }).click()
		await expect(readout(page)).toHaveText('editing')
		await expect(input).toBeFocused()
		await input.fill('Final')
		await page.keyboard.press('Enter')
		await expect(readout(page)).toHaveText('Final')
		await expect(shown(page, 'Final')).toBeVisible()
		await expect(page.getByRole('button', { name: 'Edit Title' })).toBeFocused()
		expect(errors).toEqual([])
	})
	test('a press on Save or Cancel keeps focus in the input (Safari focuses no button)', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, story('default'))
		const input = page.getByRole('textbox', { name: 'Workspace name' })
		await page.getByRole('button', { name: 'Edit Workspace name' }).click()
		await input.fill('Scratch')
		// Chromium moves focus to a pressed button, inside the field, so a real
		// click passes either way. Replay Safari's order: the press's default
		// action blurs the input to the page, then the click lands.
		const kept = await page.evaluate(() => {
			const field = document.activeElement as HTMLElement
			const cancel = [...document.querySelectorAll('button')].find(
				(button) => button.getAttribute('aria-label') === 'Cancel',
			)!
			const down = new MouseEvent('mousedown', {
				bubbles: true,
				cancelable: true,
			})
			cancel.dispatchEvent(down)
			if (!down.defaultPrevented) field.blur()
			cancel.click()
			return down.defaultPrevented
		})
		// No blur save ran ahead of the Cancel: the value never changed.
		await expect(readout(page)).toHaveText(
			'Design studio · saved 0 · cancelled 1',
		)
		expect(kept).toBe(true)
		await expect(shown(page, 'Design studio')).toBeVisible()
		expect(errors).toEqual([])
	})

	test('without controls the preview is a named button: Enter or Space edits, focus comes back to it', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, story('no-controls'))
		const name = page.getByRole('button', { name: 'Edit Display name' })
		const nameInput = page.getByRole('textbox', { name: 'Display name' })
		await expect(name).toHaveAccessibleDescription('Ada')

		// Focus activation: Tab edits, Escape puts focus back on the preview
		// without starting another edit.
		await page.keyboard.press('Tab')
		await expect(nameInput).toBeFocused()
		await page.keyboard.press('Escape')
		await expect(name).toBeFocused()
		await expect(nameInput).toBeHidden()
		await expect(readout(page)).toHaveText(
			'start preview-focus, end escape-key',
		)
		// Enter edits from there; a save returns focus the same way.
		await page.keyboard.press('Enter')
		await expect(nameInput).toBeFocused()
		await nameInput.fill('Ada L.')
		await page.keyboard.press('Enter')
		await expect(name).toBeFocused()
		await expect(name).toHaveAccessibleDescription('Ada L.')
		await page.keyboard.press(' ')
		await expect(nameInput).toBeFocused()
		await page.keyboard.press('Escape')
		await expect(name).toBeFocused()
		await expect(readout(page)).toHaveText(
			'start preview-focus, end escape-key, start preview-press, end enter-key, start preview-press, end escape-key',
		)

		// Double-click activation: still a tab stop, and Enter edits.
		const handle = page.getByRole('button', { name: 'Edit Handle' })
		const handleInput = page.getByRole('textbox', { name: 'Handle' })
		await page.keyboard.press('Tab')
		await expect(handle).toBeFocused()
		await expect(handleInput).toBeHidden()
		await page.keyboard.press('Enter')
		await expect(handleInput).toBeFocused()
		await page.keyboard.press('Escape')
		await expect(handle).toBeFocused()
		await expect(handleInput).toBeHidden()
		expect(errors).toEqual([])
	})

	test('a form submits the saved value, never the draft', async ({ page }) => {
		const errors = collectErrors(page)
		await openStory(page, story('in-form'))
		const input = page.getByRole('textbox', { name: 'Workspace name' })
		await shown(page, 'Design studio').click()
		await input.fill('Unsaved draft')
		const sent = await page.evaluate(() => {
			const form = document.querySelector('form')!
			return [...new FormData(form).entries()].map(([k, v]) => `${k}=${v}`)
		})
		expect(sent).toEqual(['workspace=Design studio', 'slug='])
		await page.keyboard.press('Enter')
		await expect(shown(page, 'Unsaved draft')).toBeVisible()
		const after = await page.evaluate(() =>
			new FormData(document.querySelector('form')!).get('workspace'),
		)
		expect(after).toBe('Unsaved draft')
		expect(errors).toEqual([])
	})

	test('an empty required field stops the submit, starts an edit and shows why', async ({
		page,
	}) => {
		const errors = collectErrors(page)
		await openStory(page, story('in-form'))
		const slug = page.getByRole('textbox', { name: 'Slug' })
		await page.getByRole('button', { name: 'Create workspace' }).click()
		await expect(slug).toBeFocused()
		await expect(slug).toHaveAttribute('aria-invalid', 'true')
		await expect(slug).toHaveAccessibleDescription(/\S/)
		await expect(readout(page)).toHaveText('nothing yet')

		// A save clears the message; the next submit goes through.
		await slug.fill('design-studio')
		await page.keyboard.press('Enter')
		await expect(slug).toBeHidden()
		await expect(
			page.getByRole('textbox', { name: 'Slug', includeHidden: true }),
		).not.toHaveAttribute('aria-invalid', 'true')
		await page.getByRole('button', { name: 'Create workspace' }).click()
		await expect(readout(page)).toHaveText(
			'workspace=Design studio&slug=design-studio',
		)
		expect(errors).toEqual([])
	})
})
