import type { Locator, Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { motionTokens } from '../../src/motion/fluid/motion-tokens'
import { collectFindings, type Finding } from '../diagnostics/sweep'
import { detachedElements, skipOnDevServer } from './leaks'
import {
	collectErrors,
	openStory,
	settle,
	settleAll,
	switchStory,
} from './story'

// Field on UI SDK (docs/ui-sdk-migration/components/field.md): the look, the
// error's motion, forms and Glaze's layering. Labelling, validation and the
// controls' wiring are the conformance contract
// (tests/conformance/field.contract.ts). Everything reads what a user or
// assistive technology observes (role, name, description, focus, computed
// style, geometry) or UI SDK's documented attributes (data-slot).

const story = (name: string) => `fluid-field--${name}`
// The library's spring tiers (src/motion/fluid/springs.ts `fluidSpring`, which
// loads StyleX and cannot be imported here), through the generator.
const tiers = {
	fast: { duration: 0.08, bounce: 0, exit: { duration: 0.06 } },
	moderate: { duration: 0.16, bounce: 0, exit: { duration: 0.12 } },
	slow: { duration: 0.24, bounce: 0.12, exit: { duration: 0.16 } },
}
const tokens = motionTokens(tiers)
// The Storybook `tempo` global's 5× tokens (.storybook/motion-tempo.stylex.ts,
// generated the same way from the tiers stretched 5×).
const tempoTokens = motionTokens(
	Object.fromEntries(
		Object.entries(tiers).map(([name, tier]) => [
			name,
			{
				...tier,
				duration: tier.duration * 5,
				exit: { duration: tier.exit.duration * 5 },
			},
		]),
	) as typeof tiers,
)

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
	return () => {
		expect(errors).toEqual([])
		expect(findings).toEqual([])
	}
}

const css = (target: Locator, property: string, pseudo?: string) =>
	target.evaluate(
		(node, [name, pseudo]) =>
			getComputedStyle(node, pseudo ?? null).getPropertyValue(name!),
		[property, pseudo] as const,
	)

const box = async (target: Locator) => (await target.boundingBox())!

/**
 * Runs `act` in the page, then samples `target` (a selector) every animation
 * frame until its transitions have finished (conventions §8, timing): the frame
 * timestamps from the action, each frame's `read` value, the frame the
 * element's last transition ended (`completed`, ms from the action), the
 * measured frame interval, and the element's computed duration and delay (ms).
 * Fails, rather than returning, when the transition has not finished within
 * `limit` ms.
 */
async function sampleTransition(
	page: Page,
	options: {
		act: string
		target: string
		read: 'opacity' | 'height' | 'stroke-dashoffset'
		limit?: number
	},
) {
	const result = await page.evaluate(
		async ({ act, target, read, limit }) => {
			// oxlint-disable-next-line typescript/no-implied-eval -- rebuilds a probe serialized from the test into the page
			const run = new Function(act) as () => void
			const origin = performance.now()
			run()
			const frames: { t: number; value?: number; running: number }[] = []
			let completed: number | undefined
			let seen = false
			let timing: { duration: number; delay: number } | undefined
			const ms = (value: string) =>
				Math.max(
					...value
						.split(', ')
						.map((part) =>
							part.endsWith('ms')
								? Number.parseFloat(part)
								: Number.parseFloat(part) * 1000,
						),
				)
			for (;;) {
				const now = await new Promise<number>(requestAnimationFrame)
				const element = document.querySelector<Element>(target)
				const shown =
					element && getComputedStyle(element).display !== 'none'
						? element
						: undefined
				const running = shown
					? shown.getAnimations().filter((a) => a.playState === 'running')
							.length
					: 0
				const style = shown ? getComputedStyle(shown) : undefined
				frames.push({
					t: now - origin,
					value: style
						? read === 'height'
							? shown!.getBoundingClientRect().height
							: Number.parseFloat(style.getPropertyValue(read))
						: undefined,
					running,
				})
				if (shown && !timing)
					timing = {
						duration: ms(style!.transitionDuration),
						delay: ms(style!.transitionDelay),
					}
				if (running > 0) seen = true
				if (seen && running === 0) {
					completed = now - origin
					break
				}
				if (now - origin > limit)
					return { timedOut: true as const, frames, timing }
			}
			return { timedOut: false as const, frames, completed, timing }
		},
		{ limit: 4000, ...options },
	)
	if (result.timedOut)
		throw new Error(
			`${options.target}: its transition did not finish within ${options.limit ?? 4000}ms of the action (${result.frames.length} frames sampled)`,
		)
	const intervals = result.frames
		.slice(1)
		.map((frame, i) => frame.t - result.frames[i]!.t)
		.sort((a, b) => a - b)
	return {
		frames: result.frames,
		completed: result.completed!,
		timing: result.timing!,
		frameMs: intervals[Math.floor(intervals.length / 2)]!,
	}
}

const errorOf = (field: Locator) => field.locator('[data-slot="field-error"]')
const fieldOf = (page: Page, label: string) =>
	page.locator('[data-slot="field"]').filter({
		has: page.getByText(label, { exact: true }),
	})

test.describe('Field', () => {
	test('at rest: a 1px-border box at the control height, a muted label and description', async ({
		page,
	}) => {
		const done = await open(page, 'parts')
		const email = page.getByRole('textbox', { name: 'Email' })
		expect(await css(email, 'border-top-width')).toBe('1px')
		expect((await box(email)).height).toBe(36)
		const label = page.getByText('Email', { exact: true })
		const description = page.getByText('We only use it for receipts.')
		expect(await css(label, 'color')).toBe(await css(description, 'color'))
		expect(await css(label, 'color')).not.toBe(await css(email, 'color'))
		// The label sits 4px above the box, the description 4px below it.
		expect(
			(await box(email)).y - ((await box(label)).y + (await box(label)).height),
		).toBe(4)
		expect((await box(description)).y - ((await box(email)).y + 36)).toBe(4)
		done()
	})

	test('a field with no message ends at its control: no dead row', async ({
		page,
	}) => {
		const done = await open(page, 'basic')
		const field = page.locator('[data-slot="field"]')
		// The decorated control's box is its frame, the border included.
		const control = page
			.getByRole('textbox', { name: 'Search' })
			.locator('xpath=..')
		const bottom = (await box(field)).y + (await box(field)).height
		expect(
			bottom - ((await box(control)).y + (await box(control)).height),
		).toBe(0)
		done()
	})

	test('hover fills the box; focus darkens the border to neutral and wins over the invalid tint', async ({
		page,
	}) => {
		const done = await open(page, 'validation')
		const email = page.getByRole('textbox', { name: 'Email' })
		const website = page.getByRole('textbox', { name: 'Website' })
		const rest = await css(email, 'background-color')
		const ring = await css(email, 'border-top-color')
		await email.hover()
		await expect.poll(() => css(email, 'background-color')).not.toBe(rest)
		await page.mouse.move(0, 0)
		await page.getByRole('button', { name: 'Save' }).click()
		// The first invalid control has focus: the neutral ring, no fill.
		await expect(email).toBeFocused()
		await settle(email)
		await settle(website)
		const focusRing = await css(email, 'border-top-color')
		const invalidRing = await css(website, 'border-top-color')
		expect(focusRing).not.toBe(ring)
		expect(invalidRing).not.toBe(ring)
		expect(invalidRing).not.toBe(focusRing)
		await email.hover()
		await expect.poll(() => css(email, 'background-color')).toBe(rest)
		// The invalid field's label turns to the error color with it.
		const error = errorOf(fieldOf(page, 'Website'))
		const websiteLabel = page.getByText('Website', { exact: true })
		await settle(websiteLabel)
		await settle(error)
		expect(await css(websiteLabel, 'color')).toBe(await css(error, 'color'))
		done()
	})

	test('disabled: the control and its text dim, and the box takes no hover fill', async ({
		page,
	}) => {
		const done = await open(page, 'parts')
		const workspace = page.getByRole('textbox', { name: 'Workspace' })
		// Decorated by its icon, the box around the control is what dims.
		const frame = workspace.locator('xpath=..')
		expect(await css(frame, 'opacity')).toBe('0.5')
		expect(await css(workspace, 'opacity')).toBe('1')
		expect(
			await css(page.getByText('Workspace', { exact: true }), 'opacity'),
		).toBe('0.5')
		expect(await css(page.getByText('Managed by your admin.'), 'opacity')).toBe(
			'0.5',
		)
		const rest = await css(frame, 'background-color')
		await frame.hover({ force: true })
		await settle(frame)
		expect(await css(frame, 'background-color')).toBe(rest)
		// A plain control dims itself.
		await open(page, 'in-fieldset')
		expect(
			await css(page.getByRole('textbox', { name: 'Company' }), 'opacity'),
		).toBe('0.5')
		done()
	})

	test('a required control marks its label with an asterisk that is not part of the name', async ({
		page,
	}) => {
		const done = await open(page, 'parts')
		const required = page.getByText('Project name', { exact: true })
		expect(await css(required, 'content', '::after')).toBe('"*" / ""')
		expect(
			await css(page.getByText('Email', { exact: true }), 'content', '::after'),
		).toBe('none')
		await expect(
			page.getByRole('textbox', { name: 'Project name', exact: true }),
		).toBeVisible()
		done()
	})

	test('icon: the glyph sits inside the box before the text and wakes on hover and focus', async ({
		page,
	}) => {
		const done = await open(page, 'basic')
		const control = page.getByRole('textbox', { name: 'Search' })
		const glyph = page.locator('[data-slot="field"] svg')
		const frame = control.locator('xpath=..')
		const c = await box(frame)
		const g = await box(glyph)
		expect(g.x - c.x).toBe(13)
		expect(Math.round(g.y + g.height / 2)).toBe(Math.round(c.y + c.height / 2))
		// The text starts 8px after the glyph.
		const text =
			(await box(control)).x +
			Number.parseFloat(await css(control, 'padding-left'))
		expect(text - (g.x + g.width)).toBe(8)
		const muted = await css(glyph, 'color')
		expect(await css(glyph, 'stroke-width')).toBe('1.5px')
		await control.focus()
		await expect.poll(() => css(glyph, 'stroke-width')).toBe('2px')
		await expect.poll(() => css(glyph, 'color')).not.toBe(muted)
		await control.blur()
		await expect.poll(() => css(glyph, 'stroke-width')).toBe('1.5px')
		await control.hover()
		await expect.poll(() => css(glyph, 'stroke-width')).toBe('2px')
		done()
	})

	test('right to left: the glyph and the text start at the right edge', async ({
		page,
	}) => {
		const done = await open(page, 'rtl')
		const control = page.getByRole('textbox')
		const glyph = page.locator('[data-slot="field"] svg')
		const c = await box(control.locator('xpath=..'))
		const g = await box(glyph)
		expect(c.x + c.width - (g.x + g.width)).toBe(13)
		const text = await box(control)
		const end =
			text.x +
			text.width -
			Number.parseFloat(await css(control, 'padding-right'))
		expect(g.x - end).toBe(8)
		done()
	})

	test('an error opens from no height and fades in on the moderate spring, led by its glyph', async ({
		page,
	}) => {
		const done = await open(page, 'validation', { tempo: '5' })
		const field = fieldOf(page, 'Email')
		const sample = await sampleTransition(page, {
			act: `document.querySelector('form button[type="submit"]').click()`,
			target: 'form [data-slot="field-error"]',
			read: 'height',
		})
		const final = (await box(errorOf(field))).height
		expect(final).toBeGreaterThan(0)
		const shown = sample.frames.filter((f) => f.value !== undefined)
		// It starts closed, and passes through partway frames.
		expect(shown[0]!.value!).toBeLessThan(final)
		expect(
			shown.filter((f) => f.value! > 0.1 * final && f.value! < 0.9 * final)
				.length,
		).toBeGreaterThanOrEqual(2)
		// It lasts its token time: the 5× tempo stretches the `moderate`
		// spring's duration, and the transition ends within that duration
		// (plus its delay) of the press, give or take a frame of style
		// recalculation and a frame of sampling.
		expect(sample.timing.duration).toBe(
			Number.parseFloat(tempoTokens.moderateSpringDuration),
		)
		expect(sample.timing.delay).toBe(0)
		const expected = sample.timing.duration + sample.timing.delay
		const tolerance = 3 * sample.frameMs
		expect(sample.completed).toBeGreaterThanOrEqual(expected - tolerance)
		expect(sample.completed).toBeLessThanOrEqual(expected + tolerance)
		await openStory(page, story('validation'))
		await page.getByRole('button', { name: 'Save' }).click()
		const error = errorOf(fieldOf(page, 'Email'))
		expect(await css(error, 'transition-property')).toBe('opacity, height')
		expect(await css(error, 'transition-duration')).toBe(
			`${Number.parseFloat(tokens.moderateSpringDuration) / 1000}s`,
		)
		expect(await css(error, 'transition-timing-function')).toMatch(
			/^linear\(0 0%, /,
		)
		// The glyph: a 14px mask in the error's color before the text.
		expect(await css(error, 'width', '::before')).toBe('14px')
		expect(await css(error, 'mask-image', '::before')).toMatch(
			/^url\("data:image\/svg\+xml/,
		)
		done()
	})

	test('reduced motion: the error fades in at its full height', async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: 'reduce' })
		const done = await open(page, 'validation', { tempo: '5' })
		const first = await page.evaluate(async () => {
			const form = document.querySelector('form')!
			;(
				form.querySelector('button[type="submit"]') as HTMLButtonElement
			).click()
			for (;;) {
				await new Promise(requestAnimationFrame)
				const error = form.querySelector<HTMLElement>(
					'[data-slot="field-error"]',
				)
				if (error)
					return {
						height: error.getBoundingClientRect().height,
						opacity: Number(getComputedStyle(error).opacity),
					}
			}
		})
		const final = (await box(errorOf(fieldOf(page, 'Email')))).height
		expect(first.height).toBe(final)
		expect(first.opacity).toBeLessThan(1)
		done()
	})

	test('without its own text, an error shows the browser’s message', async ({
		page,
	}) => {
		const done = await open(page, 'validation')
		await page.getByRole('button', { name: 'Save' }).click()
		const website = page.getByRole('textbox', { name: 'Website' })
		const message = await website.evaluate(
			(input) => (input as HTMLInputElement).validationMessage,
		)
		expect(message).not.toBe('')
		await expect(errorOf(fieldOf(page, 'Website'))).toHaveText(message)
		await expect(website).toHaveAccessibleDescription(message)
		done()
	})

	test('a textarea grows from three lines to ten, then scrolls; a native select keeps the box', async ({
		page,
	}) => {
		const done = await open(page, 'controls')
		const long = page.getByRole('textbox', { name: 'Notes' })
		const short = page.getByRole('textbox', { name: 'Summary' })
		const select = page.getByRole('combobox', { name: 'Department' })
		const line = Number.parseFloat(await css(short, 'line-height'))
		// 36px control with one line in it: 8px above and below the text.
		expect((await box(short)).height).toBe(line * 3 + 16)
		expect((await box(long)).height).toBe(line * 10 + 16)
		expect(await long.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(
			true,
		)
		expect((await box(select)).height).toBe(36)
		expect(await css(select, 'cursor')).toBe('pointer')
		expect(await css(select, 'border-top-color')).toBe(
			await css(short, 'border-top-color'),
		)
		await short.fill('One\nTwo\nThree\nFour')
		await expect.poll(async () => (await box(short)).height).toBe(line * 4 + 16)
		done()
	})

	test('a horizontal field puts a Switch beside its label, and the text lines up in one column', async ({
		page,
	}) => {
		const done = await open(page, 'with-controls')
		const control = page.getByRole('switch', {
			name: 'Two-factor authentication',
		})
		const label = page.getByText('Two-factor authentication', { exact: true })
		const description = page.getByText('Ask for a code when you sign in.')
		const s = await box(control)
		const l = await box(label)
		expect(l.x).toBeGreaterThan(s.x + s.width)
		expect(Math.abs(l.y - s.y)).toBeLessThanOrEqual(2)
		expect((await box(description)).x).toBe(l.x)
		// Beside a switch the label reads in the text color, not muted.
		expect(await css(label, 'color')).not.toBe(await css(description, 'color'))
		expect(await css(label, 'cursor')).toBe('pointer')
		// A Select field stays a column.
		const trigger = page.getByRole('combobox', { name: 'Visibility' })
		const visibility = page.getByText('Visibility', { exact: true })
		expect((await box(trigger.locator('xpath=..'))).x).toBe(
			(await box(visibility)).x,
		)
		done()
	})

	test('forms: the field’s name submits, a disabled fieldset leaves the value out, reset restores', async ({
		page,
	}) => {
		const done = await open(page, 'in-fieldset')
		const submitted = page.locator('[data-readout="submitted"]')
		await page.getByRole('button', { name: 'Save' }).click()
		await expect(submitted).toHaveText('city=Lisbon')
		const company = page.getByRole('textbox', { name: 'Company' })
		expect(await css(company, 'opacity')).toBe('0.5')
		await page.getByRole('button', { name: 'Enable billing' }).click()
		await page.getByRole('button', { name: 'Save' }).click()
		await expect(submitted).toHaveText('company=Celados&city=Lisbon')
		await open(page, 'with-controls')
		await page.getByRole('switch').click()
		await page.getByRole('button', { name: 'Save' }).click()
		await expect(submitted).toHaveText('mfa=on&visibility=team')
		await page.getByRole('button', { name: 'Reset' }).click()
		await expect(page.getByRole('switch')).toHaveAttribute(
			'aria-checked',
			'false',
		)
		done()
	})

	test('a controlled value keeps every keystroke', async ({ page }) => {
		const warnings: string[] = []
		page.on('console', (message) => {
			if (
				/UNCOMMITTED_INPUT_OVERWRITTEN|STORE_WRITE_OUTSIDE_SETTER/.test(
					message.text(),
				)
			)
				warnings.push(message.text())
		})
		const done = await open(page, 'basic')
		const search = page.getByRole('textbox', { name: 'Search' })
		await search.pressSequentially('teamspace', { delay: 20 })
		await expect(search).toHaveValue('teamspace')
		await search.press('Backspace')
		await expect(search).toHaveValue('teamspac')
		expect(warnings).toEqual([])
		done()
	})

	test('native attributes, handlers, render and styles reach each part', async ({
		page,
	}) => {
		const done = await open(page, 'native-props')
		const field = page.locator('#native-field')
		await expect(field).toHaveAttribute('data-probe', 'field')
		await expect(field).toHaveClass(/app-field/)
		expect(await css(field, 'padding-top')).toBe('2px')
		// Glaze's own layout survives beside the app's class and style.
		expect(await css(field, 'display')).toBe('flex')
		await expect(page.locator('[data-probe="label"]')).toHaveClass(/app-label/)
		const control = page.getByRole('textbox', { name: 'Native' })
		await expect(control).toHaveAttribute('id', 'native-control')
		await expect(control).toHaveAttribute('data-probe', 'control')
		await expect(control).toHaveClass(/app-control/)
		expect(await css(control, 'width')).toBe('240px')
		expect(await css(control, 'min-width')).toBe('200px')
		expect(await css(control, 'border-top-width')).toBe('1px')
		// The label still names a control whose id the app chose.
		await expect(page.locator('[data-probe="label"]')).toHaveAttribute(
			'for',
			'native-control',
		)
		await expect(control).toHaveAccessibleDescription(
			/Typed keys are counted\./,
		)
		await expect(control).toHaveAccessibleDescription(/Always shown\./)
		// `render` swaps the error's element.
		await expect(page.locator('[data-probe="error"]')).toHaveJSProperty(
			'tagName',
			'P',
		)
		// The app's handler runs; preventDefault() keeps the key out.
		await control.focus()
		await page.keyboard.type('ax')
		await expect(page.locator('[data-readout="keys"]')).toHaveText('2')
		await expect(control).toHaveValue('a')
		done()
	})

	test('reserveMessage: an appearing error moves nothing below its field, and only fades in', async ({
		page,
	}) => {
		const done = await open(page, 'messages', { tempo: '5' })
		const invite = page.getByRole('textbox', { name: 'Invite code' })
		const below = page.locator('[data-probe="below"]')
		const before = { below: (await box(below)).y }
		// Every frame while the error opens: the neighbours stay, the error is
		// at its full height from its first frame and fades in.
		await invite.focus()
		const frames = await page.evaluate(async () => {
			const below = document.querySelector<HTMLElement>('[data-probe="below"]')!
			const input = document.querySelector<HTMLInputElement>(
				'input[name="invite"]',
			)!
			input.value = 'abc'
			input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			const out: {
				below: number
				height?: number
				opacity?: number
			}[] = []
			const start = performance.now()
			while (performance.now() - start < 1500) {
				await new Promise(requestAnimationFrame)
				const error = document.querySelector<HTMLElement>(
					'[data-slot="field"]:has(input[name="invite"]) [data-slot="field-error"]',
				)
				out.push({
					below: below.getBoundingClientRect().y,
					height: error?.getBoundingClientRect().height,
					opacity: error ? Number(getComputedStyle(error).opacity) : undefined,
				})
				if (error && Number(getComputedStyle(error).opacity) === 1) break
			}
			return out
		})
		await expect(errorOf(fieldOf(page, 'Invite code'))).toBeVisible()
		for (const frame of frames) expect(frame.below).toBe(before.below)
		const shown = frames.filter((f) => f.height !== undefined)
		expect(shown.length).toBeGreaterThan(1)
		expect(shown[0]!.height).toBe(16)
		expect(shown[0]!.opacity).toBeLessThan(1)
		// Gone again, the line stays reserved.
		await invite.fill('ABC-1234')
		await expect(errorOf(fieldOf(page, 'Invite code'))).toHaveCount(0)
		expect((await box(below)).y).toBe(before.below)
		done()
	})

	test('a description stays while an error shows: both describe the control', async ({
		page,
	}) => {
		const done = await open(page, 'messages')
		const handle = page.getByRole('textbox', { name: 'Handle' })
		const description = page.getByText('Letters, numbers and dashes.')
		await expect(handle).toHaveAccessibleDescription(
			'Letters, numbers and dashes.',
		)
		await handle.fill('ada')
		await page.getByRole('button', { name: 'Toggle error' }).click()
		const error = errorOf(fieldOf(page, 'Handle'))
		await expect(error).toHaveText('That handle is taken.')
		await expect(description).toBeVisible()
		await expect(handle).toHaveAttribute('aria-invalid', 'true')
		await expect(handle).toHaveValue('ada')
		await expect(handle).toHaveAccessibleDescription(
			'Letters, numbers and dashes. That handle is taken.',
		)
		// The error sits under the description.
		expect((await box(error)).y).toBeGreaterThan((await box(description)).y)
		await page.getByRole('button', { name: 'Toggle error' }).click()
		await expect(error).toHaveCount(0)
		await expect(handle).not.toHaveAttribute('aria-invalid', 'true')
		await expect(handle).toHaveAccessibleDescription(
			'Letters, numbers and dashes.',
		)
		done()
	})

	test('several errors: one per message, duplicates collapsed by the app, each led by its glyph', async ({
		page,
	}) => {
		const done = await open(page, 'multiple-errors')
		await settleAll(page)
		const password = fieldOf(page, 'Password')
		await expect(errorOf(password)).toHaveText([
			'At least 8 characters.',
			'Add a number.',
		])
		for (const error of await errorOf(password).all())
			expect(await css(error, 'mask-image', '::before')).toMatch(/^url\(/)
		await expect(
			page.getByRole('textbox', { name: 'Password' }),
		).toHaveAccessibleDescription('At least 8 characters. Add a number.')
		// The errors stack 4px apart under the control.
		const [first, second] = await errorOf(password).all()
		expect((await box(second!)).y - ((await box(first!)).y + 16)).toBe(4)
		await expect(errorOf(fieldOf(page, 'Name'))).toHaveText('Required.')
		done()
	})

	test('success: a tick draws at the trailing edge while the field is not invalid', async ({
		page,
	}) => {
		const done = await open(page, 'decorations')
		await settleAll(page)
		const name = page.getByRole('textbox', { name: 'Full name' })
		const tickOf = (label: string) =>
			fieldOf(page, label).locator('svg:has(> path[pathLength])')
		const tick = tickOf('Full name')
		await expect(tick).toBeVisible()
		const frame = await box(name.locator('xpath=..'))
		const t = await box(tick)
		expect(frame.x + frame.width - (t.x + t.width)).toBe(13)
		expect(await css(tick, 'color')).not.toBe(await css(name, 'color'))
		await name.fill('')
		await expect(tick).toBeHidden()
		// Shown again, it draws: its path starts undrawn.
		const first = await page.evaluate(async () => {
			const input =
				document.querySelector<HTMLInputElement>('input[name="name"]')!
			input.value = 'Ada'
			input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			for (;;) {
				await new Promise(requestAnimationFrame)
				const path = input.parentElement!.querySelector('path[pathLength]')
				if (path && getComputedStyle(path.parentElement!).display !== 'none')
					return Number.parseFloat(getComputedStyle(path).strokeDashoffset)
			}
		})
		expect(first).toBeGreaterThan(0)
		await expect(tick).toBeVisible()
		await expect
			.poll(() => css(tick.locator('path'), 'stroke-dashoffset'))
			.toBe('0px')
		// FF input-copy's draw: 0.08s (the `fast` tier), ease out.
		expect(await css(tick.locator('path'), 'transition-duration')).toBe('0.08s')
		expect(await css(tick.locator('path'), 'transition-timing-function')).toBe(
			'ease-out',
		)
		// An invalid email has no tick; fixed, it gains one and the error goes.
		const email = page.getByRole('textbox', { name: 'Email' })
		await expect(email).toHaveAttribute('aria-invalid', 'true')
		await expect(fieldOf(page, 'Email').locator('svg').nth(1)).toBeHidden()
		await email.fill('ada@example.com')
		await expect(email).not.toHaveAttribute('aria-invalid', 'true')
		await expect(fieldOf(page, 'Email').locator('svg').nth(1)).toBeVisible()
		await expect(
			page.getByText('We only use it for sign-in links.'),
		).toBeVisible()
		done()
	})

	test('success: the tick draws over the fast duration, ending on time', async ({
		page,
	}) => {
		const done = await open(page, 'decorations', { tempo: '5' })
		const name = page.getByRole('textbox', { name: 'Full name' })
		await name.fill('')
		const path = fieldOf(page, 'Full name').locator('path[pathLength]')
		await expect(path).toHaveCount(0)
		const sample = await sampleTransition(page, {
			act: `const input = document.querySelector('input[name="name"]');
				input.value = 'Ada';
				input.dispatchEvent(new InputEvent('input', { bubbles: true }))`,
			target: '[data-slot="field"]:has(input[name="name"]) path[pathLength]',
			read: 'stroke-dashoffset',
		})
		const drawn = sample.frames.filter((f) => f.value !== undefined)
		// Undrawn first, drawn last, partway between.
		expect(drawn[0]!.value!).toBeGreaterThan(0.5)
		expect(drawn.at(-1)!.value!).toBe(0)
		expect(
			drawn.filter((f) => f.value! > 0.05 && f.value! < 0.95).length,
		).toBeGreaterThanOrEqual(2)
		// FF input-copy's 0.08s (the `fast` tier) at the 5× tempo, ending
		// within that time (plus its delay) of the keystroke.
		expect(sample.timing.duration).toBe(
			Number.parseFloat(tempoTokens.fastDuration),
		)
		const expected = sample.timing.duration + sample.timing.delay
		const tolerance = 3 * sample.frameMs
		expect(sample.completed).toBeGreaterThanOrEqual(expected - tolerance)
		expect(sample.completed).toBeLessThanOrEqual(expected + tolerance)
		done()
	})

	test('success yields to an error, and the trailing glyph stands in for the tick', async ({
		page,
	}) => {
		const done = await open(page, 'decorations')
		const field = fieldOf(page, 'Handle')
		const [glyph, tick] = await field.locator('svg').all()
		await expect(tick!).toBeVisible()
		await expect(glyph!).toBeHidden()
		await page.getByRole('button', { name: 'Mark handle taken' }).click()
		await expect(errorOf(field)).toHaveText('That handle is taken.')
		await expect(tick!).toBeHidden()
		await expect(glyph!).toBeVisible()
		done()
	})

	test('trailingIcon: a glyph at the trailing edge that wakes with the control', async ({
		page,
	}) => {
		const done = await open(page, 'decorations')
		await settleAll(page)
		const search = page.getByRole('textbox', { name: 'Search' })
		const glyph = fieldOf(page, 'Search').locator('svg')
		const frame = await box(search.locator('xpath=..'))
		const g = await box(glyph)
		expect(frame.x + frame.width - (g.x + g.width)).toBe(13)
		expect(Math.round(g.y + g.height / 2)).toBe(
			Math.round(frame.y + frame.height / 2),
		)
		// The text ends 8px before the glyph.
		const s = await box(search)
		expect(g.x - (s.x + s.width)).toBe(8)
		expect(await css(glyph, 'stroke-width')).toBe('1.5px')
		await search.focus()
		await expect.poll(() => css(glyph, 'stroke-width')).toBe('2px')
		// The visually hidden label still names the control.
		const label = page.locator('label', { hasText: 'Search' })
		expect((await box(label)).width).toBeLessThanOrEqual(1)
		done()
	})

	test('a decorated box: hover fill, focus and invalid borders, disabled dims, a press on its padding focuses the control', async ({
		page,
	}) => {
		const done = await open(page, 'decorations')
		const name = page.getByRole('textbox', { name: 'Full name' })
		const frame = name.locator('xpath=..')
		await page.mouse.move(0, 0)
		await settle(frame)
		const rest = {
			fill: await css(frame, 'background-color'),
			ring: await css(frame, 'border-top-color'),
		}
		expect(await css(frame, 'border-top-width')).toBe('1px')
		// The control inside draws no box of its own.
		expect(await css(name, 'border-top-width')).toBe('0px')
		await frame.hover()
		await expect.poll(() => css(frame, 'background-color')).not.toBe(rest.fill)
		const emailFrame = page
			.getByRole('textbox', { name: 'Email' })
			.locator('xpath=..')
		const invalid = await css(emailFrame, 'border-top-color')
		expect(invalid).not.toBe(rest.ring)
		// A press on the box's padding, left of the glyph, focuses the control.
		const f = await box(frame)
		await page.mouse.click(f.x + 4, f.y + f.height / 2)
		await expect(name).toBeFocused()
		await settle(frame)
		const focus = await css(frame, 'border-top-color')
		expect(focus).not.toBe(rest.ring)
		expect(focus).not.toBe(invalid)
		expect(await css(frame, 'background-color')).toBe(rest.fill)
		// Focus wins over the invalid tint.
		await page.getByRole('textbox', { name: 'Email' }).focus()
		await settle(emailFrame)
		expect(await css(emailFrame, 'border-top-color')).toBe(focus)
		const company = page.getByRole('textbox', { name: 'Company' })
		const companyFrame = company.locator('xpath=..')
		await expect(company).toBeDisabled()
		expect(await css(companyFrame, 'opacity')).toBe('0.5')
		await companyFrame.hover({ force: true })
		await settle(companyFrame)
		expect(await css(companyFrame, 'background-color')).toBe(rest.fill)
		expect(await css(companyFrame, 'border-top-color')).toBe(rest.ring)
		done()
	})

	test('an action inside the box: a named toggle that keeps its own focus and leaves the box unringed', async ({
		page,
	}) => {
		const done = await open(page, 'decorations')
		await settleAll(page)
		const password = page.locator('input[name="password"]')
		const frame = password.locator('xpath=..')
		await expect(password).toHaveAccessibleName('Password')
		await expect(password).toHaveAttribute('type', 'password')
		await settle(frame)
		const rest = await css(frame, 'border-top-color')
		const reveal = page.getByRole('button', { name: 'Show password' })
		await expect(reveal).toHaveAttribute('aria-pressed', 'false')
		// It sits at the trailing edge, 8px after the text, inset 8px inside the
		// border.
		const r = await box(reveal)
		const f = await box(frame)
		expect(f.x + f.width - (r.x + r.width)).toBe(9)
		expect(r.x - ((await box(password)).x + (await box(password)).width)).toBe(
			8,
		)
		await reveal.click()
		await expect(password).toHaveAttribute('type', 'text')
		const hide = page.getByRole('button', { name: 'Hide password' })
		await expect(hide).toBeFocused()
		await expect(hide).toHaveAttribute('aria-pressed', 'true')
		await settle(frame)
		expect(await css(frame, 'border-top-color')).toBe(rest)
		// Tab order: the control, then its action.
		await password.focus()
		await page.keyboard.press('Tab')
		await expect(hide).toBeFocused()
		done()
	})

	test('a suffix sits after the value inside the box, muted and outside the name', async ({
		page,
	}) => {
		const done = await open(page, 'decorations')
		await settleAll(page)
		const slug = page.getByRole('textbox', { name: 'Workspace URL' })
		await expect(slug).toHaveAccessibleName('Workspace URL')
		const suffix = page.getByText('.northwind.app', { exact: true })
		const frame = await box(slug.locator('xpath=..'))
		const x = await box(suffix)
		expect(frame.x + frame.width - (x.x + x.width)).toBe(13)
		expect(x.x - ((await box(slug)).x + (await box(slug)).width)).toBe(8)
		expect(await css(suffix, 'color')).toBe(
			await css(page.getByText('Workspace URL', { exact: true }), 'color'),
		)
		expect(await css(suffix, 'font-size')).toBe(await css(slug, 'font-size'))
		done()
	})

	test('a label action sits on the label row, outside the label and the control’s name', async ({
		page,
	}) => {
		const done = await open(page, 'label-action')
		const email = page.getByRole('textbox', { name: 'Email', exact: true })
		const password = page.getByRole('textbox', {
			name: 'Password',
			exact: true,
		})
		const forgot = page.getByRole('button', { name: 'Forgot password?' })
		const phone = page.getByRole('link', { name: 'Use phone' })
		for (const action of [forgot, phone])
			expect(
				await action.evaluate((el: Element) => el.closest('label')),
			).toBeNull()
		await expect(password).toHaveAccessibleName('Password')
		await expect(email).toHaveAccessibleName('Email')
		await expect(phone).toHaveAttribute('href', '#use-phone')
		const passwordLabel = page.locator('label', { hasText: 'Password' })
		await expect(passwordLabel.locator('a, button')).toHaveCount(0)
		// One row: the label at the start, the action at the end, on one
		// baseline above the box.
		const labelBox = await box(passwordLabel)
		const forgotBox = await box(forgot)
		const fieldBox = await box(password.locator('xpath=..'))
		expect(forgotBox.x).toBeGreaterThan(labelBox.x + labelBox.width)
		expect(forgotBox.x + forgotBox.width).toBe(fieldBox.x + fieldBox.width)
		expect(forgotBox.y).toBe(labelBox.y)
		expect(forgotBox.y + forgotBox.height).toBeLessThanOrEqual(fieldBox.y)
		await passwordLabel.click()
		await expect(password).toBeFocused()
		await forgot.click()
		await expect(page.locator('[data-readout="forgot"]')).toHaveText('1')
		await expect(forgot).toBeFocused()
		// The row precedes the box: Tab reaches the action before its control.
		await email.focus()
		await page.keyboard.press('Tab')
		await expect(forgot).toBeFocused()
		await page.keyboard.press('Tab')
		await expect(password).toBeFocused()
		// The old PasswordInput scenario: the reveal action follows in the box.
		await page.keyboard.press('Tab')
		const reveal = page.getByRole('button', { name: 'Show password' })
		await expect(reveal).toBeFocused()
		await page.keyboard.press('Enter')
		await expect(password).toHaveAttribute('type', 'text')
		await expect(
			page.getByRole('button', { name: 'Hide password' }),
		).toHaveAttribute('aria-pressed', 'true')
		// A visually hidden label still names its control; its action shows.
		await expect(
			page.getByRole('textbox', { name: 'Recovery code' }),
		).toBeVisible()
		const where = page.getByRole('link', { name: 'Where is my code?' })
		await expect(where).toBeVisible()
		expect((await box(where)).x + (await box(where)).width).toBe(
			fieldBox.x + fieldBox.width,
		)
		done()
	})

	test('orientation: horizontal puts the control beside a text column; responsive follows its group’s width', async ({
		page,
	}) => {
		const done = await open(page, 'orientation')
		const sw = (name: string) => page.getByRole('switch', { name })
		const cb = (name: string) => page.getByRole('checkbox', { name })
		const text = (value: string) => page.getByText(value, { exact: true })
		await expect(fieldOf(page, 'Remember me')).toHaveAttribute(
			'data-orientation',
			'horizontal',
		)
		// The control first, at the start; one line of text centers on it.
		const remember = await box(cb('Remember me'))
		const rememberLabel = await box(text('Remember me'))
		expect(rememberLabel.x - (remember.x + remember.width)).toBe(8)
		expect(rememberLabel.y + rememberLabel.height / 2).toBe(
			remember.y + remember.height / 2,
		)
		// The label is the control's own text, not muted.
		expect(await css(text('Remember me'), 'color')).toBe(
			await css(fieldOf(page, 'Remember me'), 'color'),
		)
		// A description stacks under the label in the same column, and the
		// control aligns to the label's line.
		const newsletter = await box(cb('Newsletter'))
		const newsletterLabel = await box(text('Newsletter'))
		const newsletterText = await box(text('One email a month.'))
		expect(newsletterText.x).toBe(newsletterLabel.x)
		expect(newsletterText.y - (newsletterLabel.y + 20)).toBe(4)
		// The 16px box centers on the label's 20px line.
		expect(newsletter.y + newsletter.height / 2).toBe(
			newsletterLabel.y + newsletterLabel.height / 2,
		)
		// Responsive in a 480px group: a row, the control after its text sits at
		// the end.
		const wide = fieldOf(page, 'Notifications')
		await expect(wide).toHaveAttribute('data-orientation', 'responsive')
		const notify = await box(sw('Notifications'))
		const wideBox = await box(wide)
		expect(notify.x + notify.width).toBe(wideBox.x + wideBox.width)
		expect(notify.y).toBe((await box(text('Notifications'))).y)
		expect(
			notify.x -
				((await box(text('Push alerts on this device.'))).x +
					(await box(text('Push alerts on this device.'))).width),
		).toBeGreaterThanOrEqual(8)
		// In a 320px group (under 28rem) the same field is a column.
		const digest = await box(sw('Digest'))
		const digestText = await box(text('A summary every Monday.'))
		expect(digest.x).toBe((await box(text('Digest'))).x)
		expect(digest.y - (digestText.y + digestText.height)).toBe(4)
		// The label still toggles its control.
		await text('Remember me').click()
		await expect(cb('Remember me')).toBeChecked()
		done()
	})

	test('a disabled field or read-only control disables the action in its box and its label action; a disabled link host cancels every activation', async ({
		page,
	}) => {
		const done = await open(page, 'actions')
		const clears = page.locator('[data-readout="clears"]')
		const opens = page.locator('[data-readout="opens"]')
		const clearIn = (label: string) =>
			fieldOf(page, label).getByRole('button', { name: 'Clear' })
		// Live: the action works.
		await clearIn('Live').click()
		await expect(clears).toHaveText('1')
		// A disabled field and a read-only control: a disabled button, out of
		// the tab order, a press ignored.
		for (const label of ['Disabled', 'Read-only']) {
			const clear = clearIn(label)
			await expect(clear).toBeDisabled()
			// Playwright waits for an enabled target: force the press.
			await clear.click({ force: true })
			await expect(clears).toHaveText('1')
		}
		const why = page.getByRole('button', { name: 'Why?' })
		await expect(why).toBeDisabled()
		await why.click({ force: true })
		await expect(opens).toHaveText('0')
		// A disabled action on a link: aria-disabled, out of the tab order, and
		// neither a click, Enter nor Space navigates or runs it.
		const url = page.url()
		for (const name of ['Open profile', 'Help']) {
			const link = page.getByRole('link', { name })
			await expect(link).toHaveAttribute('aria-disabled', 'true')
			await expect(link).toHaveAttribute('tabindex', '-1')
			await link.click({ force: true })
			await link.focus()
			await page.keyboard.press('Enter')
			await page.keyboard.press('Space')
			expect(page.url()).toBe(url)
			await expect(opens).toHaveText('0')
		}
		// Tab from the control skips the disabled link.
		const control = page.getByRole('textbox', { name: 'Link action' })
		await control.focus()
		await page.keyboard.press('Tab')
		await expect(
			page.getByRole('link', { name: 'Open profile' }),
		).not.toBeFocused()
		done()
	})

	test('composed from the layers: an app-built input in the public ControlFrame joins the Field: name, description, error, success tick, the action and the box', async ({
		page,
	}) => {
		const done = await open(page, 'composed-from-the-layers')
		const handle = page.getByRole('textbox', { name: 'Handle', exact: true })
		await expect(handle).toHaveAccessibleDescription('Three letters or more.')
		await expect(handle).not.toHaveAttribute('aria-invalid', 'true')
		await expect(handle).toHaveAttribute('data-frame-control', '')
		const frame = handle.locator('xpath=..')
		await expect(frame).toHaveAttribute('data-slot', 'control-frame')
		// The field's success line reaches the app's control: the tick shows.
		const tick = frame.locator('[data-slot="frame-tick"]')
		await expect(tick).toBeVisible()
		// The FrameAction is UI SDK's button, named, and acts on the value.
		const clear = fieldOf(page, 'Handle').getByRole('button', {
			name: 'Clear',
		})
		await clear.click()
		await expect(handle).toHaveValue('')
		await expect(handle).toBeFocused()
		await expect(page.locator('[data-readout="handle"]')).toHaveText('')
		await expect(tick).toHaveCount(0)
		await handle.fill('grace')
		await expect(tick).toBeVisible()
		// A press on the box outside the control focuses it.
		await handle.blur()
		await frame.click({ position: { x: 4, y: 4 } })
		await expect(handle).toBeFocused()

		// The field's error describes the app's control and marks it invalid.
		const taken = page.getByRole('textbox', { name: 'Taken handle' })
		await expect(taken).toHaveAttribute('aria-invalid', 'true')
		await expect(taken).toHaveAccessibleDescription(
			/Shown on your profile\.\s*That handle is taken\./,
		)
		await taken.fill('ada2')
		await expect(taken).not.toHaveAttribute('aria-invalid', 'true')
		await expect(page.getByText('That handle is taken.')).toHaveCount(0)

		// A disabled field disables the control and its frame's action.
		const locked = page.getByRole('textbox', { name: 'Locked handle' })
		await expect(locked).toBeDisabled()
		await expect(
			fieldOf(page, 'Locked handle').getByRole('button', { name: 'Clear' }),
		).toBeDisabled()
		done()
	})

	test('a textarea keeps its three-to-ten-line contract in a decorated box; success={false} is the same as none', async ({
		page,
	}) => {
		const done = await open(page, 'textarea-success')
		const area = (name: string) => page.getByRole('textbox', { name })
		const geometry = (target: Locator) =>
			target.evaluate((node) => {
				const style = getComputedStyle(node)
				return {
					height: node.getBoundingClientRect().height,
					minHeight: style.minHeight,
					maxHeight: style.maxHeight,
					resize: style.resize,
					overflowY: style.overflowY,
				}
			})
		const plain = await geometry(area('Plain'))
		expect(plain).toEqual({
			height: 76,
			minHeight: '76px',
			maxHeight: '216px',
			resize: 'none',
			overflowY: 'auto',
		})
		// `success={false}` draws nothing: the same control, its own box.
		expect(await geometry(area('Success false'))).toEqual(plain)
		expect(
			await css(area('Success false').locator('xpath=..'), 'display'),
		).toBe('contents')
		// In a decorated box (success and an icon) the textarea keeps the
		// contract inside the box's 1px border, and the box follows its height:
		// the same 76px to 216px as a plain one.
		const bio = area('Bio')
		expect(await geometry(bio)).toEqual({
			height: 74,
			minHeight: '74px',
			maxHeight: '214px',
			resize: 'none',
			overflowY: 'auto',
		})
		const frame = await box(bio.locator('xpath=..'))
		expect(frame.height).toBe(76)
		expect(await css(bio, 'border-top-width')).toBe('0px')
		// Its glyphs sit on the first line: centered 18px below the top.
		const glyphs = fieldOf(page, 'Bio').locator('svg')
		await expect(glyphs).toHaveCount(2)
		for (const glyph of await glyphs.all()) {
			await expect(glyph).toBeVisible()
			const g = await box(glyph)
			expect(g.y + g.height / 2 - frame.y).toBe(18)
		}
		// Ten lines, then it scrolls, in the box too.
		const long = area('Long')
		expect((await box(long)).height).toBe(214)
		expect((await box(long.locator('xpath=..'))).height).toBe(216)
		expect(await long.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(
			true,
		)
		await bio.fill('One\nTwo\nThree\nFour')
		await expect.poll(async () => (await box(bio)).height).toBe(94)
		await expect
			.poll(async () => (await box(bio.locator('xpath=..'))).height)
			.toBe(96)
		done()
	})

	test('reserveMessage: the reserved lines hold an error of as many lines; neighbours move 0px on every frame as it enters and leaves, at both sizes', async ({
		page,
	}) => {
		const done = await open(page, 'reserve', { tempo: '5' })
		const sampleBelow = (act: string) =>
			page.evaluate(async (act) => {
				const probes = ['default', 'compact'].map((name) =>
					document.querySelector<HTMLElement>(`[data-probe="below-${name}"]`)!,
				)
				const rest = probes.map((probe) => probe.getBoundingClientRect().y)
				// oxlint-disable-next-line typescript/no-implied-eval -- rebuilds a probe serialized from the test into the page
				;(new Function(act) as () => void)()
				const moves: number[] = []
				let sawError = false
				const start = performance.now()
				while (performance.now() - start < 2500) {
					await new Promise(requestAnimationFrame)
					probes.forEach((probe, i) =>
						moves.push(probe.getBoundingClientRect().y - rest[i]!),
					)
					const errors = document.querySelectorAll('[data-slot="field-error"]')
					if (errors.length > 0) sawError = true
					const running = [...errors].some((error) =>
						error.getAnimations().some((a) => a.playState === 'running'),
					)
					if (!running && performance.now() - start > 200) break
				}
				return { moves, sawError }
			}, act)
		const toggle = `[...document.querySelectorAll('button')].find((b) => b.textContent === 'Toggle errors').click()`
		const enter = await sampleBelow(toggle)
		expect(enter.sawError).toBe(true)
		expect(enter.moves.length).toBeGreaterThan(4)
		expect(enter.moves.every((move) => move === 0)).toBe(true)
		// The errors are the lines reserved for them: one, and two.
		for (const fieldSize of ['default', 'compact']) {
			const block = page.locator(`[data-case="${fieldSize}"]`)
			const [one, two, short] = await block
				.locator('[data-slot="field-error"]')
				.all()
			const caption = Number.parseFloat(await css(one!, 'line-height'))
			expect(caption).toBe(fieldSize === 'default' ? 16 : 14)
			expect((await box(one!)).height).toBe(caption)
			expect((await box(two!)).height).toBe(2 * caption)
			// A shorter error keeps the reserved room: its box is two lines.
			expect((await box(short!)).height).toBe(2 * caption)
		}
		const leave = await sampleBelow(toggle)
		expect(leave.moves.every((move) => move === 0)).toBe(true)
		await expect(page.locator('[data-slot="field-error"]')).toHaveCount(0)
		done()
	})

	test.describe('a Select in a field', () => {
		const trigger = (page: Page, name: string) =>
			page.getByRole('combobox', { name })
		const frameOf = (page: Page, name: string) =>
			trigger(page, name).locator('xpath=..')

		test('takes its box from the control frame: hairline, hover fill, focus ring, the field’s invalid tint', async ({
			page,
		}) => {
			const done = await open(page, 'select')
			const visibility = trigger(page, 'Visibility')
			const frame = frameOf(page, 'Visibility')
			await page.mouse.move(0, 0)
			await settle(frame)
			const rest = {
				fill: await css(frame, 'background-color'),
				ring: await css(frame, 'border-top-color'),
			}
			expect(await css(frame, 'border-top-width')).toBe('1px')
			// The trigger fills the box inside its border and draws none of its own.
			expect(await css(visibility, 'border-top-width')).toBe('0px')
			const f = await box(frame)
			const t = await box(visibility)
			expect(t).toEqual({
				x: f.x + 1,
				y: f.y + 1,
				width: f.width - 2,
				height: f.height - 2,
			})
			expect(f.height).toBe(36)
			// The same box as a text control in a field.
			await open(page, 'decorations')
			const nameFrame = page
				.getByRole('textbox', { name: 'Full name' })
				.locator('xpath=..')
			await page.mouse.move(0, 0)
			await settle(nameFrame)
			expect(await css(nameFrame, 'border-top-color')).toBe(rest.ring)
			const radius = await css(nameFrame, 'border-radius')
			await open(page, 'select')
			expect(await css(frame, 'border-radius')).toBe(radius)
			await frame.hover()
			await expect
				.poll(() => css(frame, 'background-color'))
				.not.toBe(rest.fill)
			// Keyboard focus rings the box (neutral, no fill).
			await page.mouse.move(0, 0)
			await visibility.focus()
			await page.keyboard.press('Shift+Tab')
			await page.keyboard.press('Tab')
			await expect(visibility).toBeFocused()
			await settle(frame)
			const focus = await css(frame, 'border-top-color')
			expect(focus).not.toBe(rest.ring)
			// The field's invalid tint, and focus wins over it.
			const audience = frameOf(page, 'Audience')
			await page.getByRole('button', { name: 'Toggle audience error' }).click()
			await expect(trigger(page, 'Audience')).toHaveAttribute(
				'aria-invalid',
				'true',
			)
			await settle(audience)
			const invalid = await css(audience, 'border-top-color')
			expect(invalid).not.toBe(rest.ring)
			expect(invalid).not.toBe(focus)
			await trigger(page, 'Audience').focus()
			await page.keyboard.press('Shift+Tab')
			await page.keyboard.press('Tab')
			await expect(trigger(page, 'Audience')).toBeFocused()
			await settle(audience)
			expect(await css(audience, 'border-top-color')).toBe(focus)
			// Opening it still works through the frame.
			await trigger(page, 'Visibility').click()
			await expect(page.getByRole('listbox')).toBeVisible()
			await page.keyboard.press('Escape')
			done()
		})

		test('disabled by the field or by the select: the box dims and takes no fill', async ({
			page,
		}) => {
			const done = await open(page, 'select')
			const rest = await css(frameOf(page, 'Visibility'), 'background-color')
			for (const name of ['Locked by the field', 'Locked by the select']) {
				const frame = frameOf(page, name)
				await expect(trigger(page, name)).toBeDisabled()
				expect(await css(frame, 'opacity')).toBe('0.5')
				// Dimmed once: the trigger inside keeps full opacity.
				expect(await css(trigger(page, name), 'opacity')).toBe('1')
				await frame.hover({ force: true })
				await settle(frame)
				expect(await css(frame, 'background-color')).toBe(rest)
			}
			done()
		})

		test('the field’s success tick sits beside the chevron and yields to an error', async ({
			page,
		}) => {
			const done = await open(page, 'select')
			await settleAll(page)
			const visibility = trigger(page, 'Visibility')
			const [tick, chevron] = await visibility.locator('svg').all()
			await expect(tick!).toBeVisible()
			const tb = await box(tick!)
			const cb = await box(chevron!)
			// One gap before the chevron, centered on the same line.
			expect(cb.x - (tb.x + tb.width)).toBe(8)
			expect(tb.y).toBe(cb.y)
			const f = await box(frameOf(page, 'Visibility'))
			expect(f.x + f.width - (cb.x + cb.width)).toBe(13)
			expect(await css(tick!, 'color')).not.toBe(await css(chevron!, 'color'))
			// No tick without `success`.
			await expect(trigger(page, 'Audience').locator('svg')).toHaveCount(1)
			done()
		})

		test('reserveMessage and orientation apply to a field around a Select', async ({
			page,
		}) => {
			const done = await open(page, 'select', { tempo: '5' })
			const below = page.locator('[data-probe="below"]')
			const before = (await box(below)).y
			const moves = await page.evaluate(async () => {
				const probe = document.querySelector('[data-probe="below"]')!
				const rest = probe.getBoundingClientRect().y
				;[...document.querySelectorAll('button')]
					.find((b) => b.textContent === 'Toggle audience error')!
					.click()
				const out: number[] = []
				for (let i = 0; i < 30; i++) {
					await new Promise(requestAnimationFrame)
					out.push(probe.getBoundingClientRect().y - rest)
				}
				return out
			})
			await expect(errorOf(fieldOf(page, 'Audience'))).toHaveText(
				'Pick an audience.',
			)
			expect(moves.every((move) => move === 0)).toBe(true)
			expect((await box(below)).y).toBe(before)
			// A horizontal row: the label, then the box at the end.
			const row = fieldOf(page, 'Row')
			const label = await box(page.getByText('Row', { exact: true }))
			const frame = await box(frameOf(page, 'Row'))
			const r = await box(row)
			expect(frame.x).toBeGreaterThan(label.x + label.width)
			expect(frame.x + frame.width).toBe(r.x + r.width)
			expect(frame.height).toBe(36)
			done()
		})
	})

	test.describe('forced colors', () => {
		test.use({ forcedColors: 'active' })

		test('the box keeps its edge: the border, in the system color', async ({
			page,
		}) => {
			const done = await open(page, 'parts')
			const email = page.getByRole('textbox', { name: 'Email' })
			expect(await css(email, 'border-top-style')).toBe('solid')
			expect(await css(email, 'border-top-width')).toBe('1px')
			await email.focus()
			await expect.poll(() => css(email, 'outline-width')).toBe('2px')
			done()
		})

		test('a drawn frame keeps a 1px edge, a 2px outline while its control has focus (origin/next drew none)', async ({
			page,
		}) => {
			const done = await open(page, 'decorations')
			const name = page.getByRole('textbox', { name: 'Full name' })
			const frame = name.locator('xpath=..')
			expect(await css(frame, 'border-top-style')).toBe('solid')
			expect(await css(frame, 'border-top-width')).toBe('1px')
			await name.focus()
			await expect.poll(() => css(frame, 'outline-width')).toBe('2px')
			done()
		})
	})

	test('underline variant draws a bottom rule only and darkens on focus-within across text, decorated, textarea and Select', async ({
		page,
	}) => {
		const done = await open(page, 'underline')
		const name = page.getByRole('textbox', { name: 'Full name' })
		const workspace = page.getByRole('textbox', { name: 'Workspace' })
		const notes = page.getByRole('textbox', { name: 'Notes' })
		const role = page.getByRole('combobox', { name: 'Role' })
		const email = page.getByRole('textbox', { name: 'Work email' })

		const workspaceFrame = fieldOf(page, 'Workspace').locator(
			'[data-slot="control-frame"]',
		)
		const roleFrame = fieldOf(page, 'Role').locator(
			'[data-slot="control-frame"]',
		)

		for (const el of [name, workspaceFrame, notes, roleFrame]) {
			expect(await css(el, 'border-top-width')).toBe('0px')
			expect(await css(el, 'border-left-width')).toBe('0px')
			expect(await css(el, 'border-right-width')).toBe('0px')
			expect(await css(el, 'border-bottom-width')).toBe('1px')
			expect(await css(el, 'border-top-left-radius')).toBe('0px')
		}

		// Focus darkens the bottom rule to foreground ink on both bare control and ControlFrame.
		const restRule = await css(name, 'border-bottom-color')
		const ink = await css(name, 'color')
		expect(restRule).not.toBe(ink)
		await name.focus()
		await expect.poll(() => css(name, 'border-bottom-color')).toBe(ink)

		// Decorated ControlFrame darkens on :focus-within.
		const restFrameRule = await css(workspaceFrame, 'border-bottom-color')
		await workspace.focus()
		await expect
			.poll(() => css(workspaceFrame, 'border-bottom-color'))
			.toBe(ink)
		expect(restFrameRule).not.toBe(ink)

		// Framed Select inside underline Field darkens on focus and drops horizontal padding.
		expect(await css(role, 'padding-left')).toBe('0px')
		await role.focus()
		await expect.poll(() => css(roleFrame, 'border-bottom-color')).toBe(ink)

		// Invalid underline field carries a distinct bottom rule color from rest.
		expect(await css(email, 'border-bottom-color')).not.toBe(restRule)
		done()
	})

	test('underline Field propagates variant="underline" to email, password, select and date picker', async ({
		page,
	}) => {
		const done = await open(page, 'underline-form')
		const email = page.getByRole('textbox', { name: 'Work email' })
		const password = page.getByRole('textbox', { name: 'Password' })
		const passwordFrame = password.locator('..')
		const roleFrame = fieldOf(page, 'Role').locator(
			'[data-slot="control-frame"]',
		)
		const dateFrame = fieldOf(page, 'Start date').locator(
			'[data-slot="control-frame"]',
		)

		for (const el of [email, passwordFrame, roleFrame, dateFrame]) {
			expect(await css(el, 'border-top-width')).toBe('0px')
			expect(await css(el, 'border-left-width')).toBe('0px')
			expect(await css(el, 'border-right-width')).toBe('0px')
			expect(await css(el, 'border-bottom-width')).toBe('1px')
			expect(await css(el, 'border-top-left-radius')).toBe('0px')
			expect(await css(el, 'padding-left')).toBe('0px')
		}

		const ink = await css(email, 'color')
		await password.focus()
		await expect.poll(() => css(passwordFrame, 'border-bottom-color')).toBe(ink)
		await page.getByRole('textbox', { name: 'Start date' }).focus()
		await expect.poll(() => css(dateFrame, 'border-bottom-color')).toBe(ink)
		done()
	})

	test('unmounted fields leave no element behind', async ({ page }) => {
		const done = await open(page, 'with-controls')
		await skipOnDevServer(page)
		await page.getByRole('button', { name: 'Save' }).click()
		await page.getByText('Two-factor authentication').click()
		for (let round = 0; round < 10; round++) {
			await switchStory(page, 'fluid-button--variants')
			await page.waitForFunction(
				() => !document.querySelector('[data-slot="field"]'),
			)
			await switchStory(page, story('validation'))
			await page.getByRole('button', { name: 'Save' }).click()
			await page.waitForFunction(
				() => !!document.querySelector('[data-slot="field-error"]'),
			)
		}
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="field"]'),
		)
		await expect
			.poll(() => detachedElements(page, '[data-slot^="field"]'))
			.toBe(0)
		done()
	})

	test('the leak check sees a field something still holds', async ({
		page,
	}) => {
		await openStory(page, story('parts'))
		await skipOnDevServer(page)
		await page.evaluate(() => {
			;(globalThis as { held?: Element | null }).held = document.querySelector(
				'[data-slot="field-group"]',
			)
		})
		await switchStory(page, 'fluid-button--variants')
		await page.waitForFunction(
			() => !document.querySelector('[data-slot="field"]'),
		)
		// One held group keeps its whole detached tree: its three fields.
		expect(await detachedElements(page, '[data-slot="field"]')).toBe(3)
	})
})
