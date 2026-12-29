import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

import { holdAnimations, stepAnimation } from '../animation-clock'
import { collectFindings, type Finding } from '../diagnostics/sweep'
import {
	expectMonotonicToward,
	expectNeverPasses,
	sampleTransitionFrames,
} from '../transition-frames'
import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, settle, switchStory } from './story'

// Checkbox on UI SDK (docs/ui-sdk-migration/components/checkbox.md): the look,
// motion and Glaze's layering. Keyboard, focus and ARIA are the conformance
// contract (tests/conformance/checkbox.contract.ts). Everything reads what a
// user or assistive technology observes (role, ARIA, focus, computed style,
// geometry) or UI SDK's documented attributes (data-slot, data-checked).

const story = (name: string) => `fluid-checkbox--${name}`

/** Opens a story, failing the test on page errors and Solid dev diagnostics. */
async function open(
	page: Page,
	name: string,
	globals: Record<string, string> = {},
	args: Record<string, string> = {},
) {
	const errors = collectErrors(page)
	const findings: Finding[] = []
	collectFindings(page, () => name, findings)
	await openStory(page, story(name), globals, args)
	await page.evaluate(() => document.fonts.ready)
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

const css = (target: Locator, property: string) =>
	target.evaluate(
		(node, name) => getComputedStyle(node).getPropertyValue(name),
		property,
	)

const box = async (target: Locator) => (await target.boundingBox())!
const cb = (page: Page, name: string) =>
	page.getByRole('checkbox', { name, exact: true })
/** The labeled row around a checkbox. */
const rowOf = (control: Locator) => control.locator('xpath=..')
/** The row's visible text (after the bold ghost that holds its width). */
const textOf = (control: Locator) =>
	rowOf(control).locator('span > span').last()
const textCell = (control: Locator) => rowOf(control).locator('> span')
const checkPath = (control: Locator) =>
	control.locator('[data-mark="check"] path')
const dashPath = (control: Locator) =>
	control.locator('[data-mark="indeterminate"] path')
const offset = (path: Locator) =>
	path.evaluate((node) => parseFloat(getComputedStyle(node).strokeDashoffset))

/** A generated `motion` value (ms or s) from src/styles/tokens.stylex.ts. */
function generatedMs(key: string) {
	const source = readFileSync(
		new URL('../../src/styles/tokens.stylex.ts', import.meta.url),
		'utf8',
	)
	const match = new RegExp(`\\b${key}: '([\\d.]+)(ms)?'`).exec(source)
	if (!match) throw new Error(`motion.${key} not found in tokens.stylex.ts`)
	return match[2] ? Number(match[1]) : Number(match[1]) * 1000
}

/**
 * Records, in the page, the time from the next `pointerdown` to the creation
 * (`transitionrun`) of each transition on a mark path inside `selector`, and
 * any transition that is cancelled (a reversed or cut transition). Read it with
 * `readStart`.
 */
async function watchStart(page: Page, selector: string) {
	await page.evaluate((selector) => {
		const w = window as unknown as {
			__start: { origin: number; runs: number[]; cancels: number }
		}
		w.__start = { origin: NaN, runs: [], cancels: 0 }
		const inside = (event: Event) =>
			event.target instanceof Element &&
			event.target.matches(`${selector} [data-mark] path`)
		document.addEventListener(
			'pointerdown',
			(event) => {
				w.__start.origin = event.timeStamp
			},
			{ capture: true, once: true },
		)
		document.addEventListener('transitionrun', (event) => {
			if (inside(event)) w.__start.runs.push(event.timeStamp - w.__start.origin)
		})
		document.addEventListener('transitioncancel', (event) => {
			if (inside(event)) w.__start.cancels++
		})
	}, selector)
}

const readStart = (page: Page) =>
	page.evaluate(
		() =>
			(
				window as unknown as {
					__start: { runs: number[]; cancels: number }
				}
			).__start,
	)

/** Resolves at the first recorded `transitionrun` (within a second). */
const waitForRun = (page: Page) =>
	page.evaluate(async () => {
		const w = window as unknown as { __start: { runs: number[] } }
		const deadline = performance.now() + 1000
		while (w.__start.runs.length === 0 && performance.now() < deadline)
			await new Promise(requestAnimationFrame)
	})

// The press to the transition's creation: the indicator mounts in the press's
// task and its transition is created at the next style update. A bound, not a
// duration: a delay added to the draw (or a frame-chained start) breaks it.
const startBoundMs = 150

/**
 * The press started one transition on the mark promptly: one `transitionrun`
 * within `startBoundMs` of the press (its `transition-delay` counted), and none
 * cancelled (a reversed or cut transition) once the indicator has settled.
 */
async function expectPromptStart(page: Page, path: string) {
	await expect
		.poll(async () => (await readStart(page)).runs.length)
		.toBeGreaterThan(0)
	// Two more frames: a reversal would land by then.
	await page.evaluate(
		() =>
			new Promise((resolve) =>
				requestAnimationFrame(() => requestAnimationFrame(resolve)),
			),
	)
	const start = await readStart(page)
	const delayMs =
		(await page.evaluate(
			(selector) =>
				Number.parseFloat(
					getComputedStyle(document.querySelector(selector)!).transitionDelay,
				),
			path,
		)) * 1000
	expect(start.runs).toHaveLength(1)
	expect(start.cancels).toBe(0)
	expect(start.runs[0]! + delayMs).toBeLessThanOrEqual(startBoundMs)
}

/** A mark path's dash offset: 1 erased, 0 drawn. */
const dashOffset = (element: Element) =>
	Number.parseFloat(getComputedStyle(element).strokeDashoffset)

test.describe('Checkbox', () => {
	test('a labeled row toggles from its text, lights on hover, and checked takes a semibold label but no fill', async ({
		page,
	}) => {
		const done = await open(page, 'standalone')
		const sms = cb(page, 'Text messages')
		const email = cb(page, 'Email updates')
		await page.mouse.move(0, 0)
		const rest = {
			color: await css(textCell(sms), 'color'),
			bg: await css(rowOf(sms), 'background-color'),
			weight: await css(textCell(sms), 'font-variation-settings'),
		}
		// Hover lights the text and fills the row.
		await textOf(sms).hover()
		await settle(rowOf(sms))
		expect(await css(textCell(sms), 'color')).not.toBe(rest.color)
		const hoverBg = await css(rowOf(sms), 'background-color')
		expect(hoverBg).not.toBe(rest.bg)
		// A click on the text toggles once; the text turns semibold (as on the
		// checked Email row) and the hovered row keeps the highlight, no tint.
		await textOf(sms).click()
		await expect(sms).toBeChecked()
		await settle(rowOf(sms))
		expect(await css(rowOf(sms), 'background-color')).toBe(hoverBg)
		expect(await css(textCell(sms), 'font-variation-settings')).not.toBe(
			rest.weight,
		)
		// Checked, the text keeps the foreground once the pointer leaves, and
		// the row clears like the checked Email row: checked is not selected.
		await page.mouse.move(0, 0)
		await expect.poll(() => css(rowOf(sms), 'background-color')).toBe(rest.bg)
		expect(await css(rowOf(email), 'background-color')).toBe(rest.bg)
		await expect
			.poll(() => css(textCell(sms), 'color'))
			.toBe(await css(textCell(email), 'color'))
		expect(await css(textCell(sms), 'color')).not.toBe(rest.color)
		// The bold ghost holds the width: the row does not grow.
		const width = (await box(rowOf(sms))).width
		await textOf(sms).click()
		await expect(sms).not.toBeChecked()
		expect((await box(rowOf(sms))).width).toBe(width)
		done()
	})

	test('rows toggle by pointer and keyboard, and a mixed "select all" follows', async ({
		page,
	}) => {
		const done = await open(page, 'standalone')
		const email = cb(page, 'Email updates')
		const sms = cb(page, 'Text messages')
		const calls = cb(page, 'Phone calls')
		const all = cb(page, 'Select all')
		await expect(email).toBeChecked()
		await expect(sms).not.toBeChecked()
		await expect(calls).toBeDisabled()
		await expect(all).toBeChecked({ indeterminate: true })
		await sms.focus()
		await page.keyboard.press('Space')
		await expect(sms).toBeChecked()
		await page.keyboard.press('Space')
		await expect(sms).not.toBeChecked()
		// Select all checks every row and clears the mixed state.
		await all.click()
		await expect(all).toBeChecked()
		await expect(sms).toBeChecked()
		// The disabled row ignores the pointer.
		const before = await calls.isChecked()
		await textOf(calls).click({ force: true })
		expect(await calls.isChecked()).toBe(before)
		done()
	})

	test('keyboard focus rings the row; a pointer click does not', async ({
		page,
	}) => {
		const done = await open(page, 'standalone')
		const email = cb(page, 'Email updates')
		const sms = cb(page, 'Text messages')
		await textOf(sms).click()
		expect(await css(rowOf(sms), 'outline-style')).toBe('none')
		await page.keyboard.press('Shift+Tab')
		await expect(email).toBeFocused()
		expect(await css(rowOf(email), 'outline-style')).toBe('solid')
		expect(await css(rowOf(email), 'outline-width')).toBe('1px')
		expect(await css(rowOf(email), 'outline-offset')).toBe('1px')
		expect(await css(rowOf(sms), 'outline-style')).toBe('none')
		done()
	})

	test('the square: 16px, a 1.5px border, the 5px corner; checked, the border clears for the fill and the tick sits centered', async ({
		page,
	}) => {
		const done = await open(page, 'states')
		const off = cb(page, 'Bare unchecked')
		const on = cb(page, 'Bare checked')
		const square = await box(off)
		expect([square.width, square.height]).toEqual([16, 16])
		// 1.5px, which Chrome snaps to whole device pixels (1px at 1×), as it did
		// for the old square.
		expect(await css(off, 'border-top-style')).toBe('solid')
		expect(
			parseFloat(await css(off, 'border-top-width')),
		).toBeGreaterThanOrEqual(1)
		expect(await css(off, 'border-top-left-radius')).toBe('5px')
		expect(await css(on, 'border-top-color')).toBe('rgba(0, 0, 0, 0)')
		expect(await css(on, 'background-color')).not.toBe(
			await css(off, 'background-color'),
		)
		const tick = await box(on.locator('[data-mark="check"]'))
		const onBox = await box(on)
		expect([tick.width, tick.height]).toEqual([18, 18])
		expect(tick.x + tick.width / 2).toBe(onBox.x + onBox.width / 2)
		expect(tick.y + tick.height / 2).toBe(onBox.y + onBox.height / 2)
		// No indicator while unchecked.
		await expect(off.locator('[data-slot="checkbox-indicator"]')).toHaveCount(0)
		done()
	})

	test('a mixed box draws the dash, not the tick; a press checks it: the dash erases and the tick draws', async ({
		page,
	}) => {
		const done = await open(page, 'states')
		const mixed = cb(page, 'Bare mixed')
		await expect(mixed).toBeChecked({ indeterminate: true })
		expect(await offset(dashPath(mixed))).toBe(0)
		expect(await offset(checkPath(mixed))).toBe(1)
		await mixed.click()
		await expect(mixed).toBeChecked()
		await expect.poll(() => offset(checkPath(mixed))).toBe(0)
		await expect.poll(() => offset(dashPath(mixed))).toBe(1)
		done()
	})

	test('an already-checked box paints its tick drawn from the first frame', async ({
		page,
	}) => {
		await page.addInitScript(() => {
			const w = window as unknown as { __first: (number | null)[] }
			w.__first = []
			const tick = () => {
				const path = document.querySelector(
					'[data-slot="checkbox"][data-checked] [data-mark="check"] path',
				)
				w.__first.push(
					path ? parseFloat(getComputedStyle(path).strokeDashoffset) : null,
				)
				if (w.__first.filter((v) => v !== null).length < 30)
					requestAnimationFrame(tick)
			}
			requestAnimationFrame(tick)
		})
		const done = await open(page, 'standalone')
		await page.waitForFunction(
			() =>
				(window as unknown as { __first: (number | null)[] }).__first.filter(
					(v) => v !== null,
				).length >= 30,
		)
		const frames = await page.evaluate(
			() => (window as unknown as { __first: (number | null)[] }).__first,
		)
		expect(frames.filter((v) => v !== null && v !== 0)).toEqual([])
		done()
	})

	test('the tick draws over the fast token, ease-out, from fully erased, starting promptly', async ({
		page,
	}) => {
		const done = await open(page, 'states')
		const off = cb(page, 'Bare unchecked')
		const drawMs = generatedMs('fastDuration')
		await watchStart(page, '[aria-label="Bare unchecked"]')
		await holdAnimations(
			page,
			'[aria-label="Bare unchecked"] [data-mark] path',
			'now',
		)
		await off.click()
		// The draw starts promptly and never reverses.
		await expect(
			off.locator(
				'[data-slot="checkbox-indicator"]:not([data-starting-style])',
			),
		).toHaveCount(1)
		await expectPromptStart(
			page,
			'[aria-label="Bare unchecked"] [data-mark="check"] path',
		)
		const draw = await stepAnimation(checkPath(off), dashOffset)
		expect(draw.name).toBe('stroke-dashoffset')
		expect(draw.duration).toBeCloseTo(drawMs, 3)
		const pose = draw.steps.map((step) => step.value)
		// From fully erased to drawn, only ever forward; ease-out: a quarter of
		// the time draws more than a quarter of the stroke.
		expect(pose[0]).toBeCloseTo(1, 3)
		for (let i = 1; i < pose.length; i++)
			expect(pose[i]).toBeLessThan(pose[i - 1]!)
		expect(pose[1]).toBeLessThan(0.7)
		expect(pose.at(-1)).toBeCloseTo(0, 3)
		await expect(off).toBeChecked()
		done()
	})

	test('the tick erases over two thirds of the fast exit, ease-in, before the indicator leaves (5× tempo)', async ({
		page,
	}) => {
		// UI SDK removes a leaving indicator on its own clock (about its
		// duration plus a frame or two), not when its transition finishes, so a
		// held erase must be stepped inside that window: at 5× tempo (every tier
		// 5× slower through the tokens) the window is ~250ms.
		const done = await open(page, 'states', { tempo: '5' })
		const on = cb(page, 'Bare checked')
		const eraseMs = (generatedMs('fastExit') * 2 * 5) / 3
		const path = '[aria-label="Bare checked"] [data-mark="check"] path'
		await watchStart(page, '[aria-label="Bare checked"]')
		await holdAnimations(
			page,
			'[aria-label="Bare checked"] [data-mark] path',
			'now',
		)
		await on.click()
		// Read the start while the path is in the document: once the erase is
		// stepped to its end UI SDK removes the indicator, and an event on a
		// detached node never reaches the document's listener.
		await waitForRun(page)
		const erase = await stepAnimation(checkPath(on), (node) => ({
			offset: Number.parseFloat(getComputedStyle(node).strokeDashoffset),
			// The indicator is still there while it erases.
			mounted: node.closest('[data-slot="checkbox-indicator"]') !== null,
		}))
		expect(erase.name).toBe('stroke-dashoffset')
		expect(erase.duration).toBeCloseTo(eraseMs, 3)
		const pose = erase.steps.map((step) => step.value.offset)
		expect(pose[0]).toBeCloseTo(0, 3)
		for (let i = 1; i < pose.length; i++)
			expect(pose[i]).toBeGreaterThan(pose[i - 1]!)
		// Ease-in: a quarter of the time erases less than a quarter.
		expect(pose[1]).toBeLessThan(0.25)
		expect(pose.at(-1)).toBeCloseTo(1, 3)
		expect(erase.steps.every((step) => step.value.mounted)).toBe(true)
		await expect(on).not.toBeChecked()
		// One transition, started promptly; then the indicator leaves.
		const start = await readStart(page)
		expect(start.runs).toHaveLength(1)
		expect(start.cancels).toBe(0)
		expect(start.runs[0]!).toBeLessThanOrEqual(startBoundMs)
		await expect(page.locator(path)).toHaveCount(0)
		done()
	})

	test('a bare square darkens its border on hover, checked too; a disabled one stays put', async ({
		page,
	}) => {
		const done = await open(page, 'states')
		const off = cb(page, 'Bare unchecked')
		const on = cb(page, 'Bare checked')
		const disabled = cb(page, 'Bare disabled')
		await page.mouse.move(0, 0)
		const rest = await css(off, 'border-top-color')
		// Colors fade over 80ms: read them once settled.
		await off.hover()
		await settle(off)
		const hovered = await css(off, 'border-top-color')
		expect(hovered).not.toBe(rest)
		await on.hover()
		await settle(on)
		expect(await css(on, 'border-top-color')).toBe(hovered)
		await page.mouse.move(0, 0)
		const disabledRest = await css(disabled, 'border-top-color')
		expect(await css(disabled, 'opacity')).toBe('0.5')
		await disabled.hover({ force: true })
		await settle(disabled)
		expect(await css(disabled, 'border-top-color')).toBe(disabledRest)
		done()
	})

	test('disabled: faded, out of reach, never toggles; read-only: focusable, never toggles', async ({
		page,
	}) => {
		const done = await open(page, 'states')
		const disabled = cb(page, 'Disabled')
		const readOnly = cb(page, 'Read-only')
		await expect(disabled).toBeDisabled()
		expect(await css(rowOf(disabled), 'opacity')).toBe('0.5')
		await textOf(disabled).click({ force: true })
		await expect(disabled).not.toBeChecked()
		await textOf(readOnly).click()
		await expect(readOnly).toBeChecked()
		await readOnly.focus()
		await page.keyboard.press('Space')
		await expect(readOnly).toBeChecked()
		await expect(readOnly).toHaveAttribute('aria-readonly', 'true')
		done()
	})

	test('in a Field: the field names and describes it, marks it invalid and required, and its hover lights the square', async ({
		page,
	}) => {
		const done = await open(page, 'in-field')
		const terms = cb(page, 'Accept the terms')
		const news = cb(page, 'Newsletter')
		const beta = cb(page, 'Join the beta')
		await expect(terms).toHaveAttribute('aria-invalid', 'true')
		await expect(news).toHaveAccessibleDescription('One email a month.')
		await expect(beta).toBeDisabled()
		const termsLabel = page.getByText('Accept the terms', { exact: true })
		expect(
			await termsLabel.evaluate(
				(node) => getComputedStyle(node, '::after').content,
			),
		).toContain('*')
		// Invalid and unchecked: the red border, also while its field is hovered.
		await page.mouse.move(0, 0)
		await settle(terms)
		const invalid = await css(terms, 'border-top-color')
		// Against an unchecked square that is not invalid (disabled dims the
		// element, not its border color).
		const plain = await css(beta, 'border-top-color')
		expect(invalid).not.toBe(plain)
		await termsLabel.hover()
		await settle(terms)
		expect(await css(terms, 'border-top-color')).toBe(invalid)
		// The field's text hovered lights the checked square's border.
		await page.getByText('One email a month.').hover()
		await expect
			.poll(() => css(news, 'border-top-color'))
			.not.toBe('rgba(0, 0, 0, 0)')
		// A press on the field's label toggles it.
		await page.getByText('Newsletter', { exact: true }).click()
		await expect(news).not.toBeChecked()
		done()
	})

	test.describe('choice cards', () => {
		const card = (control: Locator) =>
			control.locator('xpath=ancestor::label[@data-slot="field-label"][last()]')

		test('render as a bordered block that rings on keyboard focus and toggles on Enter', async ({
			page,
		}) => {
			const done = await open(page, 'choice-cards')
			const digest = cb(page, 'Email digest')
			const frame = card(digest)
			expect(await css(frame, 'display')).toBe('block')
			expect(await css(frame, 'border-top-width')).toBe('1px')
			expect(await css(frame, 'box-shadow')).toBe('none')
			await page.keyboard.press('Tab')
			await expect(digest).toBeFocused()
			await expect.poll(() => css(frame, 'box-shadow')).not.toBe('none')
			// The card rings, not the square.
			expect(await css(digest, 'outline-style')).toBe('none')
			await page.keyboard.press('Enter')
			await expect(digest).toBeChecked()
			await expect(page.locator('[data-readout="card"]')).toHaveText('true')
			await page.keyboard.press('Space')
			await expect(digest).not.toBeChecked()
			// A press anywhere on the card toggles once: the description, the
			// title (a <span>, not a nested label), the frame's padding.
			await page.getByText('A summary every Monday.').click()
			await expect(digest).toBeChecked()
			await page.getByText('Email digest', { exact: true }).click()
			await expect(digest).not.toBeChecked()
			await expect(page.locator('[data-readout="card"]')).toHaveText('false')
			const edge = await box(frame)
			await page.mouse.click(edge.x + edge.width - 4, edge.y + 4)
			await expect(digest).toBeChecked()
			await expect(page.locator('[data-readout="card"]')).toHaveText('true')
			done()
		})

		test('one label per card: the title is a span that names the box, the message describes it', async ({
			page,
		}) => {
			const done = await open(page, 'choice-cards')
			expect(await page.locator('label label').count()).toBe(0)
			const cards = [
				['Email digest', 'A summary every Monday.'],
				['Accept the terms', 'You must accept to continue.'],
				['Join the beta', 'Not available on your plan.'],
			] as const
			for (const [name, description] of cards) {
				const control = cb(page, name)
				await expect(control).toHaveAccessibleName(name)
				await expect(control).toHaveAccessibleDescription(description)
				// The card is the only label, and holds only phrasing content.
				const frame = card(control)
				expect(await frame.locator('label').count()).toBe(0)
				expect(await frame.locator('div, p').count()).toBe(0)
				const title = frame.getByText(name, { exact: true })
				expect(await title.evaluate((node) => node.tagName)).toBe('SPAN')
				expect(await title.getAttribute('for')).toBeNull()
			}
			done()
		})

		test('an invalid card keeps its title in the text colour; a disabled card dims its box to 0.25 and its text to 0.5, never its frame', async ({
			page,
		}) => {
			const done = await open(page, 'choice-cards')
			const titleOf = (name: string) =>
				card(cb(page, name)).getByText(name, { exact: true })
			// D1: the old card's FieldTitle stayed in the foreground.
			expect(await css(titleOf('Accept the terms'), 'color')).toBe(
				await css(titleOf('Email digest'), 'color'),
			)
			const beta = cb(page, 'Join the beta')
			expect(await css(beta, 'opacity')).toBe('0.25')
			expect(await css(titleOf('Join the beta'), 'opacity')).toBe('0.5')
			expect(
				await css(page.getByText('Not available on your plan.'), 'opacity'),
			).toBe('0.5')
			expect(await css(card(beta), 'opacity')).toBe('1')
			expect(
				await css(card(beta).locator('[data-slot="field"]'), 'opacity'),
			).toBe('1')
			// Alone (no field), a disabled box dims once, to 0.5.
			await switchStory(page, story('states'))
			expect(await css(cb(page, 'Bare disabled'), 'opacity')).toBe('0.5')
			done()
		})

		test('hovering anywhere lights the box; a disabled or invalid one stays put', async ({
			page,
		}) => {
			const done = await open(page, 'choice-cards')
			const digest = cb(page, 'Email digest')
			const terms = cb(page, 'Accept the terms')
			const beta = cb(page, 'Join the beta')
			await page.mouse.move(0, 0)
			await settle(digest)
			await settle(terms)
			const rest = await css(digest, 'border-top-color')
			const invalidRest = await css(terms, 'border-top-color')
			expect(invalidRest).not.toBe(rest)
			// The card's padding, outside the field, lights it too.
			const frame = await box(card(digest))
			await page.mouse.move(frame.x + frame.width - 4, frame.y + 4)
			await expect.poll(() => css(digest, 'border-top-color')).not.toBe(rest)
			await expect
				.poll(() => css(card(digest), 'background-color'))
				.not.toBe('rgba(0, 0, 0, 0)')
			await page.getByText('You must accept to continue.').hover()
			await settle(terms)
			expect(await css(terms, 'border-top-color')).toBe(invalidRest)
			const disabledRest = await css(beta, 'border-top-color')
			await page.getByText('Not available on your plan.').hover({ force: true })
			await settle(beta)
			expect(await css(beta, 'border-top-color')).toBe(disabledRest)
			done()
		})

		test('a card with a checked box keeps a strong border; a mixed one keeps the rest border', async ({
			page,
		}) => {
			const done = await open(page, 'choice-cards')
			const digest = cb(page, 'Email digest')
			await page.mouse.move(0, 0)
			const rest = await css(card(digest), 'border-top-color')
			await digest.click()
			await page.mouse.move(0, 0)
			await expect
				.poll(() => css(card(digest), 'border-top-color'))
				.not.toBe(rest)
			// Mixed is not checked: the old card kept its rest border.
			await switchStory(page, story('choice-card-states'))
			await page.mouse.move(0, 0)
			const plain = card(cb(page, 'Plain'))
			const mixed = card(cb(page, 'Mixed'))
			await expect(cb(page, 'Mixed')).toBeChecked({ indeterminate: true })
			expect(await css(mixed, 'border-top-color')).toBe(
				await css(plain, 'border-top-color'),
			)
			done()
		})
	})

	test('a disabled <fieldset> disables its checkboxes: look, focus, presses and the form', async ({
		page,
	}) => {
		const done = await open(page, 'outside-labels')
		const photos = cb(page, 'Photos')
		const videos = cb(page, 'Videos')
		const submitted = page.locator('[data-readout="submitted"]')
		const save = page.getByRole('button', { name: 'Save' })
		for (const control of [photos, videos]) {
			await expect(control).toBeDisabled()
			await expect(control).toHaveAttribute('data-disabled', '')
		}
		expect(await css(rowOf(photos), 'opacity')).toBe('0.5')
		expect(await css(videos, 'opacity')).toBe('0.5')
		await cb(page, 'Remember me').focus()
		await page.keyboard.press('Tab')
		await expect(photos).not.toBeFocused()
		await videos.click({ force: true })
		await expect(videos).toBeChecked()
		await save.click()
		await expect(submitted).toHaveText('nothing')
		await page.getByRole('button', { name: 'Toggle fieldset' }).click()
		await expect(photos).toBeEnabled()
		await expect.poll(() => css(rowOf(photos), 'opacity')).toBe('1')
		await videos.click()
		await expect(videos).not.toBeChecked()
		await save.click()
		await expect(submitted).toHaveText('photos=on')
		done()
	})

	test('a <label for> outside names the checkbox and a press on it toggles it', async ({
		page,
	}) => {
		const done = await open(page, 'outside-labels')
		const remember = cb(page, 'Remember me')
		await page.getByText('Remember me', { exact: true }).click()
		await expect(remember).toBeChecked()
		done()
	})

	test('form: checked boxes submit name=value, unchecked and mixed nothing; required blocks; reset restores; form joins from outside', async ({
		page,
	}) => {
		const done = await open(page, 'form')
		const submitted = page.locator('[data-readout="submitted"]')
		const reason = page.locator('[data-readout="reason"]')
		const policy = cb(page, 'Accept the policy')
		await page.getByRole('button', { name: 'Save' }).click()
		await expect(policy).toBeFocused()
		await expect(submitted).toHaveText('none')
		await policy.click()
		await page.getByRole('button', { name: 'Save' }).click()
		await expect(submitted).toHaveText(
			'digest=weekly&policy=on&locked=on&outside=on',
		)
		await cb(page, 'Weekly digest').click()
		await expect(reason).toHaveText('false press')
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(cb(page, 'Weekly digest')).toBeChecked()
		await expect(reason).toHaveText('true reset')
		await expect(policy).not.toBeChecked()
		done()
	})

	test('controller: a button outside checks it, and mixes it, and the reason says so', async ({
		page,
	}) => {
		const done = await open(page, 'controller')
		const terms = cb(page, 'Accept terms')
		await page.getByRole('button', { name: 'Check from outside' }).click()
		await expect(terms).toBeChecked()
		await expect(page.locator('[data-readout="reason"]')).toHaveText(
			'imperative',
		)
		await page.getByRole('button', { name: 'Mix from outside' }).click()
		await expect(terms).toBeChecked({ indeterminate: true })
		await expect(page.locator('p[role="status"]')).toHaveText('mixed')
		await textOf(terms).click()
		await expect(terms).toBeChecked()
		await expect(page.locator('[data-readout="reason"]')).toHaveText('press')
		done()
	})

	test('checked, mixed and unchecked change into each other on every frame: the leaving mark only erases, the arriving one only draws, and going to mixed never shows the tick (5× tempo)', async ({
		page,
	}) => {
		const done = await open(page, 'controller', { tempo: '5' })
		const terms = cb(page, 'Accept terms')
		await expect(page.locator('[data-slot="checkbox"]')).toHaveCount(1)
		// Each mark's dash offset on a frame: 0 drawn, 1 erased; a mark whose
		// indicator is not mounted shows nothing (1). The story's one checkbox.
		const read = () =>
			['check', 'indeterminate'].map((mark) => {
				const path = document.querySelector(
					`[data-slot="checkbox"] [data-mark="${mark}"] path`,
				)
				return path
					? Number.parseFloat(getComputedStyle(path).strokeDashoffset)
					: 1
			})
		const change = async (
			button: string,
			to: 'checked' | 'mixed' | 'unchecked',
		) => {
			const run = await sampleTransitionFrames(
				page,
				() => page.getByRole('button', { name: button }).click(),
				read,
			)
			expect(run.settled).toBe(true)
			const tick = [run.before[0]!, ...run.frames.map((f) => f[0]!)]
			const dash = [run.before[1]!, ...run.frames.map((f) => f[1]!)]
			// A stroke offset: no overshoot (the marks run on eases, not springs).
			expectMonotonicToward(tick, to === 'checked' ? 0 : 1, {
				tolerance: 0.001,
			})
			expectMonotonicToward(dash, to === 'mixed' ? 0 : 1, {
				tolerance: 0.001,
			})
			// More than the end state: the change took frames.
			expect(run.frames.length).toBeGreaterThan(4)
			return { tick, dash }
		}
		// Prove the start state before each change.
		await expect(terms).not.toBeChecked()
		const toMixed = await change('Mix from outside', 'mixed')
		await expect(terms).toBeChecked({ indeterminate: true })
		// Unchecked to mixed: the tick never draws, not even part of it.
		expectNeverPasses(
			toMixed.tick.filter((v) => v < 1),
			0,
			{ tolerance: 1 },
		)
		expect(toMixed.tick.every((v) => v === 1)).toBe(true)
		await change('Check from outside', 'checked')
		await expect(terms).toBeChecked()
		const fromChecked = await change('Mix from outside', 'mixed')
		await expect(terms).toBeChecked({ indeterminate: true })
		// Checked to mixed: once the tick starts erasing, no frame shows it whole
		// again (how soon it starts is the "starting promptly" tests').
		const erasing = fromChecked.tick.findIndex((v) => v > 0.001)
		expect(erasing).toBeGreaterThan(0)
		expectNeverPasses(fromChecked.tick.slice(erasing), 0, { tolerance: 0.001 })
		await change('Clear from outside', 'unchecked')
		await expect(terms).not.toBeChecked()
		await change('Check from outside', 'checked')
		await change('Clear from outside', 'unchecked')
		await expect(terms).not.toBeChecked()
		done()
	})

	test('native attributes and handlers reach the checkbox; preventDefault in a click or key handler stops the toggle; render changes its element', async ({
		page,
	}) => {
		const done = await open(page, 'native-props')
		const click = cb(page, 'Click guarded')
		const key = cb(page, 'Key guarded')
		await expect(click).toHaveAttribute('id', 'click-guarded')
		await expect(click).toHaveAttribute('data-testid', 'click-guarded')
		await expect(click).toHaveAccessibleDescription('Locked while a sync runs.')
		expect(await css(click, 'margin-inline-start')).toBe('4px')
		await click.click()
		await expect(page.locator('[data-readout="clicks"]')).toHaveText('1')
		await expect(click).not.toBeChecked()
		await textOf(click).click()
		await expect(page.locator('[data-readout="clicks"]')).toHaveText('2')
		await expect(click).not.toBeChecked()
		await key.focus()
		await page.keyboard.press('Space')
		await expect(page.locator('[data-readout="keys"]')).toHaveText(' ')
		await expect(key).not.toBeChecked()
		await expect(page.locator('[data-readout="checked"]')).toHaveText('false')
		const rendered = cb(page, 'Rendered')
		await expect(rendered).toHaveAttribute('data-testid', 'rendered')
		await rendered.click()
		await expect(rendered).toBeChecked()
		done()
	})

	test('a dynamic styles value reaches the square beside the app style', async ({
		page,
	}) => {
		const done = await open(page, 'native-props')
		const rounded = cb(page, 'Rounded')
		expect(await css(rounded, 'border-top-left-radius')).toBe('2px')
		expect(await css(rounded, 'margin-inline-start')).toBe('4px')
		done()
	})

	test('right to left: the square leads from the right', async ({ page }) => {
		const done = await open(page, 'rtl')
		const control = page.getByRole('checkbox').first()
		const square = await box(control)
		const text = await box(textOf(control))
		expect(square.x).toBeGreaterThan(text.x + text.width)
		done()
	})

	test.describe('in forced colors', () => {
		test.use({ forcedColors: 'active' })

		test('the square keeps its edge, the marks show, and keyboard focus draws an outline ring', async ({
			page,
		}) => {
			const done = await open(page, 'states')
			const off = cb(page, 'Bare unchecked')
			const on = cb(page, 'Bare checked')
			expect(await css(off, 'border-top-style')).toBe('solid')
			expect(await css(off, 'border-top-color')).not.toBe(
				await css(off, 'background-color'),
			)
			expect(await css(on.locator('[data-mark="check"]'), 'color')).not.toBe(
				await css(on, 'background-color'),
			)
			await off.focus()
			await page.keyboard.press('Tab')
			await page.keyboard.press('Shift+Tab')
			await expect(off).toBeFocused()
			expect(await css(off, 'outline-style')).toBe('solid')
			done()
		})
	})

	test.describe('group', () => {
		// Field's group acceptance matrix (field.md, "Contract for controls in a
		// Field"): disabled, read-only, invalid and required on the group and
		// on an item, names, submission, reset, a disabling <fieldset>.
		test('the group matrix: labels, disabled, read-only, invalid, required, submission, reset, fieldset', async ({
			page,
		}) => {
			const done = await open(page, 'group-form')
			const group = (name: string) =>
				page.getByRole('group', { name, exact: true })
			const submitted = page.locator('[data-readout="submitted"]')
			const save = page.getByRole('button', { name: 'Save groups' })
			// Names: the group's label (a Field's label, `aria-label`, a
			// legend through `aria-labelledby`) names the group; each item is
			// named by its own row alone.
			for (const name of ['Alerts', 'Channels', 'Backups', 'Managed']) {
				await expect(group(name)).toHaveCount(1)
			}
			// In a <fieldset>, the legend names the set and (`aria-labelledby`)
			// the group.
			const archive = page.locator('fieldset [data-slot="checkbox-group"]')
			await expect(archive).toHaveAccessibleName('Archive')
			await expect(
				group('Alerts').getByRole('checkbox', { name: 'Email', exact: true }),
			).toHaveCount(1)
			await expect(cb(page, 'Email')).toHaveAccessibleName('Email')
			// Disabled: on the group (and through a <fieldset>) every item; on
			// an item, that item. Out of the tab order, faded, never toggled.
			for (const name of [
				'Photos backup',
				'Mail backup',
				'Old posts',
				'Drafts',
				'Mobile',
			]) {
				await expect(cb(page, name)).toBeDisabled()
				expect(await css(rowOf(cb(page, name)), 'opacity')).toBe('0.5')
			}
			await expect(group('Backups')).toHaveAttribute('data-disabled', '')
			await expect(archive).toHaveAttribute('data-disabled', '')
			await rowOf(cb(page, 'Mail backup')).click({ force: true })
			await expect(cb(page, 'Mail backup')).not.toBeChecked()
			// Read-only: on the group every item, on an item that item:
			// focusable, reported, never changed.
			for (const name of ['Audit log', 'Export', 'Push']) {
				const control = cb(page, name)
				await expect(control).toHaveAttribute('aria-readonly', 'true')
				await control.focus()
				await expect(control).toBeFocused()
			}
			await cb(page, 'Export').click()
			await page.keyboard.press('Space')
			await expect(cb(page, 'Export')).not.toBeChecked()
			await cb(page, 'Push').click()
			await expect(cb(page, 'Push')).toBeChecked()
			// Invalid: the group's Field marks the group, which the error
			// describes; the items carry no state of their own.
			await expect(group('Topics')).toHaveAttribute('aria-invalid', 'true')
			await expect(group('Topics')).toHaveAccessibleDescription('Pick a topic.')
			await expect(cb(page, 'News')).not.toHaveAttribute('aria-invalid', /.*/)
			// Required: nothing checked blocks the submit and shows the error.
			await expect(group('Alerts')).toHaveAttribute('data-required', '')
			await save.click()
			await expect(page.getByText('Choose at least one alert.')).toBeVisible()
			await expect(submitted).toHaveText('none')
			// Submission: checked values under the group's name; unchecked,
			// disabled (group, item, fieldset) nothing; read-only submits.
			await cb(page, 'Email').click()
			await save.click()
			await expect(submitted).toHaveText(
				'alerts=email&channels=web&channels=push&managed=audit',
			)
			await cb(page, 'Web').click()
			await save.click()
			await expect(submitted).toHaveText(
				'alerts=email&channels=push&managed=audit',
			)
			// Reset restores every defaultValue.
			await page.getByRole('button', { name: 'Reset groups' }).click()
			await expect(cb(page, 'Email')).not.toBeChecked()
			await expect(cb(page, 'Web')).toBeChecked()
			await expect(cb(page, 'Mobile')).toBeChecked()
			await expect(cb(page, 'Photos backup')).toBeChecked()
			await expect(cb(page, 'Old posts')).toBeChecked()
			done()
		})

		test('FF CheckboxGroup: rows toggle from their text, a pointer draws no ring, arrows move focus and the highlight follows', async ({
			page,
		}) => {
			const done = await open(page, 'fixture')
			await expect(
				page.getByRole('group', { name: 'Notifications' }),
			).toBeVisible()
			const boxes = page.getByRole('checkbox')
			const ring = page.locator('[data-fluid-ring]')
			await expect(boxes).toHaveCount(4)
			await expect(boxes.nth(0)).toBeChecked()
			await expect(boxes.nth(1)).toBeChecked()
			await expect(boxes.nth(2)).not.toBeChecked()
			await expect(boxes.nth(3)).toBeChecked()
			await textOf(boxes.nth(2)).click()
			await expect(boxes.nth(2)).toBeChecked()
			await textOf(boxes.nth(2)).click()
			await expect(boxes.nth(2)).not.toBeChecked()
			await expect(ring).toHaveCount(0)
			await page.mouse.move(0, 0)
			await page.evaluate(() => (document.activeElement as HTMLElement).blur())
			// Tab from wherever the blur left the sequential focus start.
			for (let i = 0; i < 12; i++) {
				await page.keyboard.press('Tab')
				if (await boxes.nth(0).evaluate((e) => e === document.activeElement))
					break
			}
			await expect(boxes.nth(0)).toBeFocused()
			await expect(ring).toHaveCount(1)
			await page.keyboard.press('Space')
			await expect(boxes.nth(0)).not.toBeChecked()
			await page.keyboard.press('ArrowDown')
			await expect(boxes.nth(1)).toBeFocused()
			await page.keyboard.press('ArrowUp')
			await page.keyboard.press('ArrowUp')
			await expect(boxes.nth(3)).toBeFocused()
			await page.keyboard.press('Home')
			await expect(boxes.nth(0)).toBeFocused()
			await expect(
				page.locator('[data-fluid-hover-index="0"]'),
			).toHaveAttribute('data-fluid-hover-active', '')
			await page.keyboard.press('End')
			await expect(boxes.nth(3)).toBeFocused()
			await expect(ring).toHaveCount(1)
			// Focus leaving the group takes the ring with it. (Tab from the last row
			// is no way out here: the fixture has nothing after the group, so the
			// browser wraps focus back to the first row, which rightly rings.)
			await page.evaluate(() => (document.activeElement as HTMLElement).blur())
			await expect(ring).toHaveCount(0)
			done()
		})

		test('contiguous checked rows merge into one background and the layers leave with the group', async ({
			page,
		}) => {
			const done = await open(page, 'fixture')
			const selected = page.locator(
				'[data-fluid-selection]:not([data-fluid-exiting])',
			)
			// Rows 0-1 and 3 start as two blocks; checking row 2 makes one.
			await expect(selected).toHaveCount(2)
			await textOf(page.getByRole('checkbox').nth(2)).click()
			await expect.poll(() => selected.count()).toBe(1)
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="checkbox"]'),
			)
			await expect
				.poll(() => page.locator('[data-fluid-layer]').count())
				.toBe(0)
			done()
		})

		test('a controlled value and a group controller drive the rows', async ({
			page,
		}) => {
			const done = await open(page, 'group-value')
			const value = page.locator('p[role="status"]')
			const alpha = cb(page, 'Alpha')
			const beta = cb(page, 'Beta')
			await expect(value).toHaveText('b')
			await expect(alpha).not.toBeChecked()
			await expect(beta).toBeChecked()
			await page.getByRole('button', { name: 'Pick all' }).click()
			await expect(value).toHaveText('a,b')
			await expect(alpha).toBeChecked()
			await textOf(beta).click()
			await expect(value).toHaveText('a')
			await expect(beta).not.toBeChecked()
			done()
		})

		test('a parent row is mixed in between and its row takes the checked look while mixed', async ({
			page,
		}) => {
			const done = await open(page, 'group-parent')
			const parent = cb(page, 'All toppings')
			await expect(parent).toBeChecked({ indeterminate: true })
			expect(await offset(dashPath(parent))).toBe(0)
			await parent.click()
			await expect(page.locator('[data-readout="value"]')).toHaveText(
				'cheese,mushrooms,olives,peppers',
			)
			await expect(parent).toBeChecked()
			done()
		})

		test('a parent row heads its group: its label is semibold in every state, a child label only when checked', async ({
			page,
		}) => {
			const done = await open(page, 'group-parent')
			const parent = cb(page, 'All toppings')
			const weight = (name: string) =>
				cb(page, name).evaluate(
					(square) =>
						getComputedStyle(square.closest('label')!.lastElementChild!)
							.fontVariationSettings,
				)
			const semibold = await weight('All toppings')
			expect(semibold).not.toBe('normal')
			// Clear the group: the parent is unchecked and still the heading.
			await parent.click()
			await expect(parent).toBeChecked()
			await parent.click()
			await expect(parent).not.toBeChecked()
			await expect.poll(() => weight('All toppings')).toBe(semibold)
			await expect.poll(() => weight('Cheese')).not.toBe(semibold)
			done()
		})
	})

	test('unmounting leaves no checkbox alive', async ({ page }) => {
		const done = await open(page, 'standalone')
		await skipOnDevServer(page)
		await cb(page, 'Text messages').click()
		await cb(page, 'Email updates').click()
		for (let round = 0; round < 10; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="checkbox"]'),
			)
			await switchStory(page, story('standalone'))
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="checkbox"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="checkbox"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="checkbox"]'))
			.toBe(0)
		done()
	})

	test('the leak check sees a checkbox something still holds', async ({
		page,
	}) => {
		await openStory(page, story('standalone'))
		await skipOnDevServer(page)
		await page.evaluate(() => {
			;(globalThis as { held?: Element | null }).held = document.querySelector(
				'[data-slot="checkbox"]',
			)
		})
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="checkbox"]'),
		)
		expect(await detachedElements(page, '[data-slot="checkbox"]')).toBe(4)
	})
})

test.describe('composed from the layers', () => {
	test('the same roles, names, checked state, row press, group value and arrow keys as the pre-bound checkboxes', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		for (const name of ['Composed', 'Pre-bound']) {
			const control = cb(page, name)
			await expect(control).not.toBeChecked()
			// The whole labeled row toggles; the tick mounts while checked.
			await textOf(control).click()
			await expect(control).toBeChecked()
			await expect(checkPath(control)).toHaveCount(1)
			await control.press('Space')
			await expect(control).not.toBeChecked()
			const group = page.getByRole('group', {
				name: `${name} alerts`,
				exact: true,
			})
			await expect(group.getByRole('checkbox')).toHaveCount(3)
			const mentions = group.getByRole('checkbox', { name: 'Mentions' })
			const replies = group.getByRole('checkbox', { name: 'Replies' })
			await expect(mentions).toBeChecked()
			await expect(replies).not.toBeChecked()
			await group.getByText('Replies', { exact: true }).last().click()
			await expect(replies).toBeChecked()
			// The group's arrow keys move focus between rows (motion/group).
			await mentions.focus()
			await page.keyboard.press('ArrowDown')
			await expect(replies).toBeFocused()
			await page.keyboard.press('Space')
			await expect(replies).not.toBeChecked()
		}
		done()
	})
})
