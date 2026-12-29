import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

// Rating on UI SDK (docs/ui-sdk-migration/components/rating.md): the star's
// fill, the preview, forms and Glaze's layering. Keyboard, focus and ARIA are
// the conformance contract (tests/conformance/rating.contract.ts).

const story = (name: string) => `fluid-rating--${name}`

async function open(page: Page, name: string) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name))
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

const stars = (rating: Locator) => rating.locator('[data-slot="rating-item"]')
/**
 * How a star is painted (its `::before` layer): its gradient's direction and
 * the accent's share (UI SDK's `--rating-fill` resolved into the stops).
 */
const paintOf = (star: Locator) =>
	star.evaluate((n) => {
		const image = getComputedStyle(n, '::before').backgroundImage
		const share = /([\d.]+)%/.exec(image)?.[1]
		return (
			`${/to left/.test(image) ? 'rtl' : 'ltr'} ${Number(share)}%` +
			(share ? '' : ` ${image}`)
		)
	})

test.describe('Rating', () => {
	test('each star is painted up to the score; a press sets it', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const rating = page.getByRole('radiogroup', { name: 'Stay' })
		await expect(stars(rating)).toHaveCount(5)
		expect(await paintOf(stars(rating).nth(2))).toBe('ltr 100%')
		expect(await paintOf(stars(rating).nth(3))).toBe('ltr 0%')
		await rating.getByRole('radio', { name: '5 stars' }).click()
		await expect(page.locator('[data-readout="value"]')).toHaveText('5')
		await expect(page.locator('[data-readout="reason"]')).toHaveText(
			'item-press',
		)
		await page.mouse.move(0, 0)
		await expect.poll(() => paintOf(stars(rating).nth(4))).toBe('ltr 100%')
		done()
	})

	test('half stars: a press on the first half picks the half score, half the star is painted', async ({
		page,
	}) => {
		const done = await open(page, 'half')
		const rating = page.getByRole('radiogroup', { name: 'Food' })
		expect(await paintOf(stars(rating).nth(3))).toBe('ltr 50%')
		const box = (await stars(rating).nth(1).boundingBox())!
		await page.mouse.click(box.x + box.width * 0.25, box.y + box.height / 2)
		await expect(page.locator('[data-readout="value"]')).toHaveText('1.5')
		await page.mouse.move(0, 0)
		await expect.poll(() => paintOf(stars(rating).nth(1))).toBe('ltr 50%')
		done()
	})

	test('the pointer previews a score, and leaving shows the score again', async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const rating = page.getByRole('radiogroup', { name: 'Stay' })
		const last = stars(rating).nth(4)
		await last.hover()
		await expect(last).toHaveAttribute('data-highlighted', '')
		await expect.poll(() => paintOf(last)).toBe('ltr 100%')
		await page.mouse.move(0, 0)
		await expect(last).not.toHaveAttribute('data-highlighted', '')
		await expect.poll(() => paintOf(last)).toBe('ltr 0%')
		await expect(page.locator('[data-readout="value"]')).toHaveText('3')
		done()
	})

	test('read-only shows any score as one named image', async ({ page }) => {
		const done = await open(page, 'read-only')
		const image = page.getByRole('img', { name: '4.2 out of 5 stars' })
		await expect(image).toBeVisible()
		await expect(page.getByRole('radio')).toHaveCount(0)
		expect(
			await paintOf(image.locator('[data-slot="rating-item"]').nth(4)),
		).toBe('ltr 20%')
		done()
	})

	test("a star's focus ring is drawn whole: the star's mask is on its layer, never on the radio's boxes", async ({
		page,
	}) => {
		const done = await open(page, 'default')
		const rating = page.getByRole('radiogroup', { name: 'Stay' })
		await page.keyboard.press('Tab')
		const radio = rating.getByRole('radio', { checked: true })
		await expect(radio).toBeFocused()
		const ring = await radio.evaluate((n) => {
			const style = getComputedStyle(n)
			const masked: string[] = []
			for (
				let box: Element | null = n;
				box && box.getAttribute('data-slot') !== 'rating';
				box = box.parentElement
			)
				if (getComputedStyle(box).maskImage !== 'none')
					masked.push(box.getAttribute('data-slot') ?? box.tagName)
			return {
				visible: n.matches(':focus-visible'),
				drawn:
					(style.outlineStyle !== 'none' &&
						parseFloat(style.outlineWidth) > 0) ||
					style.boxShadow !== 'none',
				masked,
				star: /^url\(/.test(
					getComputedStyle(n.closest('[data-slot="rating-item"]')!, '::before')
						.maskImage,
				),
			}
		})
		expect(ring).toEqual({ visible: true, drawn: true, masked: [], star: true })
		done()
	})

	test('disabled is dimmed and takes no press', async ({ page }) => {
		const done = await open(page, 'disabled')
		const rating = page.getByRole('radiogroup', { name: 'Service' })
		expect(await rating.evaluate((n) => getComputedStyle(n).opacity)).toBe(
			'0.5',
		)
		await rating.getByRole('radio', { name: '4 stars' }).click({ force: true })
		await expect(
			rating.getByRole('radio', { name: '2 stars' }),
		).toHaveAttribute('aria-checked', 'true')
		done()
	})

	test('a form submits the score; required blocks an empty one; Reset restores', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		const submitted = page.locator('[data-readout="submitted"]')
		await page.getByRole('button', { name: 'Send review' }).click()
		await expect(submitted).toHaveText('none')
		await page
			.getByRole('radiogroup', { name: 'Overall' })
			.getByRole('radio', { name: '3 stars' })
			.click()
		await page.getByRole('button', { name: 'Send review' }).click()
		await expect(submitted).toHaveText('overall=3&value=4')
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(
			page
				.getByRole('radiogroup', { name: 'Overall' })
				.getByRole('radio', { checked: true }),
		).toHaveCount(0)
		done()
	})

	test('a controller sets the score from outside', async ({ page }) => {
		const done = await open(page, 'controller')
		await page.getByRole('button', { name: 'Rate five' }).click()
		await expect(page.locator('[data-readout="value"]')).toHaveText('5')
		done()
	})

	test('gold, and right to left the paint grows from the right', async ({
		page,
	}) => {
		const done = await open(page, 'toned')
		const rtl = page.getByRole('radiogroup', { name: 'Right to left' })
		expect(await paintOf(stars(rtl).nth(2))).toBe('rtl 50%')
		const gold = await stars(page.getByRole('radiogroup', { name: 'Gold' }))
			.first()
			.evaluate((n) => getComputedStyle(n).color)
		const brand = await stars(rtl)
			.first()
			.evaluate((n) => getComputedStyle(n).color)
		expect(gold).not.toBe(brand)
		done()
	})

	test('composed from the layers: the same roles, names and score as the pre-bound rating', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['Composed', 'Pre-bound']) {
			const rating = page.getByRole('radiogroup', { name })
			await expect(rating.getByRole('radio')).toHaveCount(5)
			await rating.getByRole('radio', { name: '2 stars' }).click()
			await page.keyboard.press('ArrowRight')
			await expect(rating.getByRole('radio', { name: '3 stars' })).toBeFocused()
			await expect(
				rating.getByRole('radio', { name: '3 stars' }),
			).toHaveAttribute('aria-checked', 'true')
			await page.mouse.move(0, 0)
			await expect.poll(() => paintOf(stars(rating).nth(2))).toBe('ltr 100%')
		}
		done()
	})

	test('unmounting leaves no rating alive', async ({ page }) => {
		const done = await open(page, 'default')
		await skipOnDevServer(page)
		await page.getByRole('radio', { name: '4 stars' }).click()
		for (let round = 0; round < 5; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="rating"]'),
			)
			await switchStory(page, story('default'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="rating"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="rating"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="rating"]'))
			.toBe(0)
		done()
	})
})
