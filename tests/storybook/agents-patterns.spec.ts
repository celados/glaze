import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// CodeBlock, Confirmation and MessageScroller (patterns/agents) through
// stories/previews/agents-code-preview.tsx.

async function open(page: Page, id: string) {
	const errors = collectErrors(page)
	await openStory(page, `patterns-agents-${id}`)
	return () => expect(errors).toEqual([])
}

const readout = (page: Page, name: string) =>
	page.locator(`[data-readout="${name}"]`)

test.describe('code block', () => {
	test.use({ permissions: ['clipboard-read', 'clipboard-write'] })

	test('copy puts the plain code on the clipboard and says so', async ({
		page,
	}) => {
		const done = await open(page, 'code-block--default')
		await page.getByRole('button', { name: 'Copy code' }).click()
		const text = await page.evaluate(() => navigator.clipboard.readText())
		expect(text).toContain('export function Example()')
		await expect(page.getByRole('status')).toHaveText('Copied')
		await expect(readout(page, 'copies')).toHaveText('1')
		await expect(page.getByRole('status')).toHaveText('', { timeout: 4000 })
		done()
	})

	test('highlighted markup renders and copy still copies the code', async ({
		page,
	}) => {
		const done = await open(page, 'code-block--highlighted')
		await expect(page.getByText('export { answer }')).toBeVisible()
		await page.getByRole('button', { name: 'Copy code' }).click()
		expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
			'const answer = 42\nexport { answer }',
		)
		done()
	})

	test('a capped body scrolls', async ({ page }) => {
		const done = await open(page, 'code-block--max-height')
		const viewport = page.getByRole('region', { name: 'Code' })
		const [client, scroll] = await viewport.evaluate((el) => [
			el.clientHeight,
			el.scrollHeight,
		])
		expect(client).toBeLessThanOrEqual(160)
		expect(scroll).toBeGreaterThan(client)
		done()
	})
})

test.describe('confirmation', () => {
	test('approve settles to the answer and keeps the height', async ({
		page,
	}) => {
		const done = await open(page, 'confirmation--default')
		const card = page.getByRole('group', { name: 'Run bun run build?' })
		await expect(card.getByRole('status')).toHaveText('')
		const before = (await card.boundingBox())!.height
		await page.getByRole('button', { name: 'Approve' }).click()
		await expect(readout(page, 'state')).toHaveText('approved')
		// The live region is there before the answer, so the answer is announced.
		await expect(card.getByRole('status')).toHaveText('Approved')
		await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0)
		await expect
			.poll(async () => (await card.boundingBox())!.height)
			.toBeCloseTo(before, 0)
		done()
	})

	test('deny settles to denied', async ({ page }) => {
		const done = await open(page, 'confirmation--default')
		await page.getByRole('button', { name: 'Deny' }).click()
		await expect(readout(page, 'state')).toHaveText('denied')
		await expect(page.getByRole('status')).toHaveText('Denied')
		done()
	})
})

test.describe('message scroller', () => {
	const viewport = (page: Page) =>
		page.getByRole('region', { name: 'Conversation' })
	const distance = (page: Page) =>
		viewport(page).evaluate(
			(el) => el.scrollHeight - el.scrollTop - el.clientHeight,
		)

	test('follows streamed text, lets go on scroll up, jumps back', async ({
		page,
	}) => {
		const done = await open(page, 'message-scroller--default')
		await expect.poll(() => distance(page)).toBeLessThan(2)
		await expect(readout(page, 'at-end')).toHaveText('true')
		const jump = page.getByRole('button', { name: 'Scroll to latest' })
		await expect(jump).toHaveAttribute('inert', '')
		await expect(jump).toHaveCSS('opacity', '0')

		await page.getByRole('button', { name: 'Stream' }).click()
		await expect.poll(() => distance(page)).toBeLessThan(2)

		await viewport(page).hover()
		await page.mouse.wheel(0, -400)
		await expect(readout(page, 'at-end')).toHaveText('false')
		await expect(jump).not.toHaveAttribute('inert')
		await expect(jump).toHaveCSS('opacity', '1')
		const top = await viewport(page).evaluate((el) => el.scrollTop)
		await page.getByRole('button', { name: 'Stream' }).click()
		await page.waitForTimeout(200)
		expect(await viewport(page).evaluate((el) => el.scrollTop)).toBe(top)

		await jump.click()
		await expect.poll(() => distance(page)).toBeLessThan(2)
		await expect(readout(page, 'at-end')).toHaveText('true')
		done()
	})

	test('an anchored turn glides to the top with its reply beneath', async ({
		page,
	}) => {
		const done = await open(page, 'message-scroller--anchored-turns')
		await page.getByRole('button', { name: 'Send' }).click()
		const turn = page.getByText('Question 6', { exact: true })
		await expect
			.poll(async () => {
				const bounds = (await viewport(page).boundingBox())!,
					rect = (await turn.boundingBox())!
				return Math.round(rect.y - bounds.y)
			})
			.toBeLessThan(40)
		await expect.poll(() => distance(page)).toBeLessThan(2)
		// A taller viewport (a resized chat panel) keeps the turn anchored.
		const offset = async () => {
			const bounds = (await viewport(page).boundingBox())!,
				rect = (await turn.boundingBox())!
			return Math.round(rect.y - bounds.y)
		}
		const before = await offset()
		await viewport(page).evaluate((el) => {
			el.style.height = `${el.clientHeight + 100}px`
			el.style.maxHeight = 'none'
		})
		await expect.poll(offset).toBeLessThan(before + 8)
		done()
	})
})
