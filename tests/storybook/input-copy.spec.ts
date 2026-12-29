import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectErrors, openStory, switchStory } from './story'

// InputCopy (patterns/blocks/input-copy) through
// stories/patterns/blocks/input-copy.stories.tsx. The clipboard is stubbed
// before the page loads: `writeText` records what it was given, or refuses.

const command =
	'npx shadcn@latest add https://www.fluidfunctionalism.com/r/input-copy.json'

type Clipboard = 'records' | 'refuses' | 'missing'

async function open(
	page: Page,
	story: string,
	clipboard: Clipboard = 'records',
	execCommand = false,
) {
	await page.addInitScript(
		([mode, fallback]) => {
			const w = window as unknown as { copied: string[] }
			w.copied = []
			Object.defineProperty(navigator, 'clipboard', {
				configurable: true,
				value:
					mode === 'missing'
						? undefined
						: {
								writeText: (text: string) =>
									mode === 'refuses'
										? Promise.reject(
												new DOMException('Denied', 'NotAllowedError'),
											)
										: Promise.resolve(void w.copied.push(text)),
							},
			})
			// The fallback copies (or fails) without touching the real clipboard.
			document.execCommand = () => {
				if (fallback) w.copied.push(`fallback:${document.getSelection()}`)
				return fallback as boolean
			}
		},
		[clipboard, execCommand] as const,
	)
	const errors = collectErrors(page)
	await openStory(page, `patterns-blocks-input-copy--${story}`)
	return () => expect(errors).toEqual([])
}

const copied = (page: Page) =>
	page.evaluate(() => (window as unknown as { copied: string[] }).copied)

test('a press writes the value, says Copied, then returns to Copy', async ({
	page,
}) => {
	const done = await open(page, 'button-variant')
	const button = page.getByRole('button', { name: 'Copy to clipboard' })
	await expect(button).toContainText('Copy')
	await button.click()
	expect(await copied(page)).toEqual([command])
	const result = page.getByRole('button', { name: 'Copied' })
	await expect(result).toContainText('Copied')
	await expect(page.getByRole('status')).toHaveText('Copied')
	// The 2000ms result window ends on its own.
	await expect(
		page.getByRole('button', { name: 'Copy to clipboard' }),
	).toBeVisible({ timeout: 4000 })
	await expect(page.getByRole('status')).toHaveText('')
	done()
})

test('a label names the button, and onCopy counts successful copies', async ({
	page,
}) => {
	const done = await open(page, 'copy-callback')
	await page.getByRole('button', { name: 'Copy Share link' }).click()
	await expect(
		page.getByRole('button', { name: 'Copied Share link' }),
	).toBeVisible()
	await expect(page.getByText('Copied 1 time', { exact: true })).toBeVisible()
	expect(await copied(page)).toEqual([
		'https://fluidfunctionalism.com/r/input-copy',
	])
	done()
})

test('a refused write with no fallback shows the failed state', async ({
	page,
}) => {
	const done = await open(page, 'button-variant', 'refuses', false)
	await page.getByRole('button', { name: 'Copy to clipboard' }).click()
	const failed = page.getByRole('button', { name: 'Copy failed' })
	await expect(failed).toContainText('Failed')
	await expect(page.getByRole('status')).toHaveText('Copy failed')
	expect(await copied(page)).toEqual([])
	await expect(
		page.getByRole('button', { name: 'Copy to clipboard' }),
	).toBeVisible({ timeout: 4000 })
	done()
})

test('a failed copy does not call onCopy', async ({ page }) => {
	const done = await open(page, 'copy-callback', 'refuses', false)
	await page.getByRole('button', { name: 'Copy Share link' }).click()
	await expect(
		page.getByRole('button', { name: 'Copy failed Share link' }),
	).toBeVisible()
	await expect(page.getByText('Copied 0 times', { exact: true })).toBeVisible()
	done()
})

test('without the Clipboard API the execCommand fallback copies', async ({
	page,
}) => {
	const done = await open(page, 'basic', 'missing', true)
	await page.getByRole('button', { name: 'Copy to clipboard' }).click()
	await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
	expect(await copied(page)).toEqual([`fallback:${command}`])
	done()
})

test('a refused write falls back to execCommand', async ({ page }) => {
	const done = await open(page, 'basic', 'refuses', true)
	await page.getByRole('button', { name: 'Copy to clipboard' }).click()
	await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
	expect(await copied(page)).toEqual([`fallback:${command}`])
	done()
})

test('the keyboard copies: Tab reaches the row, Enter and Space press it', async ({
	page,
}) => {
	const done = await open(page, 'copy-callback')
	await page.keyboard.press('Tab')
	await expect(
		page.getByRole('button', { name: 'Copy Share link' }),
	).toBeFocused()
	await page.keyboard.press('Enter')
	await expect(page.getByText('Copied 1 time', { exact: true })).toBeVisible()
	await page.keyboard.press('Space')
	await expect(page.getByText('Copied 2 times', { exact: true })).toBeVisible()
	await expect(
		page.getByRole('button', { name: 'Copied Share link' }),
	).toBeFocused()
	done()
})

test('a disabled row does not copy', async ({ page }) => {
	const done = await open(page, 'disabled')
	const button = page.getByRole('button', { name: 'Copy Invite code' })
	await expect(button).toBeDisabled()
	await button.click({ force: true })
	await page.keyboard.press('Tab')
	await expect(button).not.toBeFocused()
	expect(await copied(page)).toEqual([])
	done()
})

test('the icon tooltip names the action and turns into Copied', async ({
	page,
}) => {
	const done = await open(page, 'basic')
	const button = page.getByRole('button', { name: 'Copy to clipboard' })
	await button.hover()
	await expect(page.getByRole('tooltip')).toHaveText('Copy to clipboard')
	await button.click()
	await expect(page.getByRole('tooltip')).toHaveText('Copied')
	// The result ends under the resting pointer: the tooltip closes and stays
	// shut until the pointer leaves.
	await expect(page.getByRole('tooltip')).toBeHidden({ timeout: 4000 })
	await page.waitForTimeout(800)
	await expect(page.getByRole('tooltip')).toBeHidden()
	done()
})

test('a press without the tooltip showing never summons it', async ({
	page,
}) => {
	const done = await open(page, 'basic')
	await page.getByRole('button', { name: 'Copy to clipboard' }).click()
	await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
	await page.waitForTimeout(800)
	await expect(page.getByRole('tooltip')).toBeHidden()
	done()
})

test('unmounting during a result clears its timer', async ({ page }) => {
	const done = await open(page, 'button-variant')
	await page.getByRole('button', { name: 'Copy to clipboard' }).click()
	await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
	await switchStory(page, 'patterns-blocks-input-copy--basic')
	await expect(
		page.getByRole('button', { name: 'Copy to clipboard' }),
	).toBeVisible()
	await page.waitForTimeout(2500)
	done()
})
