import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { collectErrors, openStory } from './story'

// Tour (patterns/blocks/tour) through stories/patterns/blocks/tour.stories.tsx,
// the scenarios of the deleted tests/storybook/tour.spec.ts (0b602f58^) on the
// UI SDK DOM: a target step is a Popover, a dialog step a Dialog, both
// `role="dialog"` named by the step's title.

const story = (id: string) => `patterns-blocks-tour--${id}`
const status = (page: Page) => page.locator('[data-readout="tour-status"]')
const start = (page: Page) =>
	page.getByRole('button', { name: 'Start tour', exact: true })
// The open card: the one leaving plays its exit beside it for a moment.
// The cut-out's rectangle: the tour's one fixed box hidden from assistive
// tech. Self-contained, for `page.evaluate`.
const cutOut = () =>
	[...document.querySelectorAll<HTMLElement>('div[aria-hidden="true"]')]
		.find((element) => getComputedStyle(element).position === 'fixed')
		?.getBoundingClientRect()
		.toJSON() as DOMRect | undefined
const card = (page: Page) => page.locator('[role="dialog"]:not([inert])')
const button = (page: Page, name: string) =>
	card(page).getByRole('button', { name, exact: true })

test('next and back move through dialog and target steps; Finish completes and focus returns to the launcher', async ({
	page,
}) => {
	const errors = collectErrors(page)
	await openStory(page, story('controls'))
	await start(page).click()
	await expect(card(page)).toHaveAccessibleName('Welcome to your workspace')
	await expect(card(page)).toContainText('1 of 3')
	await expect(status(page)).toHaveText('started')
	// Focus moves into the step: its first control, the ✕.
	await expect(button(page, 'Close tour')).toBeFocused()
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Create')
	await expect(card(page)).toContainText('2 of 3')
	await expect(card(page).locator(':focus')).toHaveCount(1)
	await button(page, 'Back').click()
	await expect(card(page)).toHaveAccessibleName('Welcome to your workspace')
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Create')
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Share')
	await expect(card(page)).toContainText('3 of 3')
	await button(page, 'Finish').click()
	await expect(card(page)).toHaveCount(0)
	await expect(status(page)).toHaveText('completed')
	await expect(start(page)).toBeFocused()
	expect(errors).toEqual([])
})

test('the ✕ dismisses; the card plays its exit before it unmounts', async ({
	page,
}) => {
	await openStory(page, story('controls'))
	await start(page).click()
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Create')
	await expect(card(page)).toHaveCSS('opacity', '1')
	// Sample the card's opacity every frame until it leaves the page: it fades
	// (a value between 0 and 1) while still mounted.
	await card(page).evaluate((element) => {
		const seen: number[] = []
		Object.assign(window, { tourExit: seen })
		const sample = () => {
			if (!element.isConnected) return
			seen.push(Number(getComputedStyle(element).opacity))
			requestAnimationFrame(sample)
		}
		requestAnimationFrame(sample)
	})
	await button(page, 'Close tour').click()
	await expect(page.getByRole('dialog')).toHaveCount(0)
	expect(
		await page.evaluate(() =>
			(window as unknown as { tourExit: number[] }).tourExit.some(
				(opacity) => opacity > 0 && opacity < 1,
			),
		),
	).toBe(true)
	await expect(status(page)).toHaveText('dismissed')
	await expect(start(page)).toBeFocused()
})

test('Escape closes from either kind of step and focus returns to the launcher', async ({
	page,
}) => {
	await openStory(page, story('controls'))
	await start(page).click()
	await expect(card(page)).toHaveAccessibleName('Welcome to your workspace')
	await page.keyboard.press('Escape')
	await expect(card(page)).toHaveCount(0)
	await expect(status(page)).toHaveText('dismissed')
	await expect(start(page)).toBeFocused()
	await start(page).click()
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Create')
	await page.keyboard.press('Escape')
	await expect(card(page)).toHaveCount(0)
	await expect(start(page)).toBeFocused()
})

test('Skip on the first step ends the tour as skipped', async ({ page }) => {
	await openStory(page, story('controls'))
	await start(page).click()
	await button(page, 'Skip').click()
	await expect(card(page)).toHaveCount(0)
	await expect(status(page)).toHaveText('skipped')
	await expect(start(page)).toBeFocused()
})

test('a missing target reports not-found; unmounting the owner removes the tour', async ({
	page,
}) => {
	await openStory(page, story('controls'))
	await page.getByRole('button', { name: 'Remove target', exact: true }).click()
	await start(page).click()
	await button(page, 'Next').click()
	await expect(status(page)).toHaveText('not-found')
	await expect(card(page)).toHaveCount(0)
	await expect(start(page)).toBeFocused()
	await page
		.getByRole('button', { name: 'Restore target', exact: true })
		.click()
	await start(page).click()
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Create')
	// The page is inert under the tour; the control is clicked from script.
	await page
		.getByRole('button', { name: 'Unmount tour', exact: true })
		.evaluate((element) => (element as HTMLButtonElement).click())
	await expect(card(page)).toHaveCount(0)
	expect(await page.evaluate(cutOut)).toBeUndefined()
})

test('a target that leaves the page while its step shows ends the tour as not-found', async ({
	page,
}) => {
	await openStory(page, story('controls'))
	await start(page).click()
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Create')
	await page.evaluate(() => document.getElementById('tour-target')?.remove())
	await expect(card(page)).toHaveCount(0)
	await expect(status(page)).toHaveText('not-found')
	await expect(start(page)).toBeFocused()
	// Nothing stays inert behind the closed tour.
	await expect
		.poll(() =>
			page.evaluate(() =>
				[...document.querySelectorAll('[inert]')].map(
					(el) => `${el.tagName}#${el.id}`,
				),
			),
		)
		.toEqual([])
})

test('the cut-out follows its target across viewport changes', async ({
	page,
}) => {
	await openStory(page, story('default'))
	await start(page).click()
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Create')
	const aligned = async () => {
		const target = await page
			.getByRole('button', { name: 'Create project', exact: true })
			.boundingBox()
		const cut = await page.evaluate(cutOut)
		if (!target || !cut) return false
		// 10px around the target on every side.
		return (
			Math.abs(cut.x - (target.x - 10)) < 1 &&
			Math.abs(cut.y - (target.y - 10)) < 1 &&
			Math.abs(cut.width - (target.width + 20)) < 1 &&
			Math.abs(cut.height - (target.height + 20)) < 1
		)
	}
	await expect.poll(aligned).toBe(true)
	await page.setViewportSize({ width: 390, height: 844 })
	await expect.poll(aligned).toBe(true)
	// The card stays 10px below the cut-out, once its enter (a 4px slide) ends.
	await expect
		.poll(async () => {
			const cut = await page.evaluate(cutOut)
			const panel = await card(page).boundingBox()
			return cut && panel && Math.round(panel.y - (cut.y + cut.height))
		})
		.toBe(10)
})

test('actions wear Button variants by kind; dots mark the step', async ({
	page,
}) => {
	await openStory(page, story('target-step'))
	await expect(card(page)).toHaveAccessibleName('Create')
	await expect(card(page)).toContainText('2 of 3')
	const next = button(page, 'Next')
	const back = button(page, 'Back')
	expect(await next.evaluate((e) => getComputedStyle(e).color)).not.toBe(
		await back.evaluate((e) => getComputedStyle(e).color),
	)
	const widths = await card(page)
		.locator('[aria-hidden="true"] > span')
		.evaluateAll((dots) => dots.map((dot) => dot.getBoundingClientRect().width))
	expect(widths).toEqual([6, 24, 6])
})

test('the dialog step centers its card; the last step offers Finish', async ({
	page,
}) => {
	await openStory(page, story('dialog-step'))
	await expect(card(page)).toHaveAccessibleName('Welcome to your workspace')
	const offset = await card(page).evaluate((element) => {
		const rect = element.getBoundingClientRect()
		return [
			Math.abs(Math.round(rect.left + rect.width / 2 - innerWidth / 2)),
			Math.abs(Math.round(rect.top + rect.height / 2 - innerHeight / 2)),
			Math.round(rect.width),
		]
	})
	expect(offset).toEqual([0, 0, 320])
	await openStory(page, story('last-step'))
	await expect(card(page)).toHaveAccessibleName('Share')
	await expect(button(page, 'Finish')).toBeVisible()
	await expect(button(page, 'Back')).toBeVisible()
})

test('a target that is hidden ends the tour as not-found, when its step opens and while it shows', async ({
	page,
}) => {
	await openStory(page, story('controls'))
	const hide = (hidden: boolean) =>
		page.evaluate((value) => {
			const target = document.getElementById('tour-target')
			if (target) target.hidden = value
		}, hidden)
	await hide(true)
	await start(page).click()
	await button(page, 'Next').click()
	await expect(status(page)).toHaveText('not-found')
	await expect(card(page)).toHaveCount(0)
	await hide(false)
	await start(page).click()
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Create')
	// Still in the page, but drawing nothing: the tour has nothing to point at.
	await hide(true)
	await expect(status(page)).toHaveText('not-found')
	await expect(card(page)).toHaveCount(0)
	await expect(start(page)).toBeFocused()
})

test('a target clipped by a scroll container is scrolled into it before its step shows', async ({
	page,
}) => {
	await openStory(page, story('controls'))
	// Move the target to the bottom of a short scroll container: the container
	// sits inside the window, the target below its visible part.
	await page.evaluate(() => {
		const target = document.getElementById('tour-target')
		if (!target) return
		const box = document.createElement('div')
		box.id = 'tour-clip'
		box.style.cssText = 'height: 60px; overflow: auto'
		const filler = document.createElement('div')
		filler.style.height = '240px'
		target.replaceWith(box)
		box.append(filler, target)
	})
	const clipped = () =>
		page.evaluate(() => {
			const box = document.getElementById('tour-clip')?.getBoundingClientRect()
			const rect = document
				.getElementById('tour-target')
				?.getBoundingClientRect()
			if (!box || !rect) return true
			return rect.top < box.top || rect.bottom > box.bottom
		})
	expect(await clipped()).toBe(true)
	await start(page).click()
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Create')
	expect(await clipped()).toBe(false)
	// The cut-out rings the target where it now is.
	await expect
		.poll(async () => {
			const target = await page.locator('#tour-target').boundingBox()
			const cut = await page.evaluate(cutOut)
			return (
				!!target &&
				!!cut &&
				Math.abs(cut.y - (target.y - 10)) < 1 &&
				Math.abs(cut.x - (target.x - 10)) < 1
			)
		})
		.toBe(true)
})

test('focus returns to the start button even when the click did not focus it (Safari)', async ({
	page,
}) => {
	await openStory(page, story('controls'))
	// Another button has focus; the start button is clicked without taking it,
	// as Safari clicks a button.
	await page.getByRole('button', { name: 'Share', exact: true }).focus()
	await start(page).evaluate((element) => {
		;(element as HTMLButtonElement).click()
	})
	await expect(card(page)).toHaveAccessibleName('Welcome to your workspace')
	await page.keyboard.press('Escape')
	await expect(card(page)).toHaveCount(0)
	await expect(start(page)).toBeFocused()
})

test('the scrim leaves the top layer once its fade-out ends, and sits below every card', async ({
	page,
}) => {
	await openStory(page, story('controls'))
	const scrim = () =>
		[
			...document.querySelectorAll<HTMLElement>(
				'[popover="manual"][aria-hidden="true"]',
			),
		].map((element) => element.matches(':popover-open'))
	expect(await page.evaluate(scrim)).toEqual([false])
	await start(page).click()
	await expect(card(page)).toHaveAccessibleName('Welcome to your workspace')
	expect(await page.evaluate(scrim)).toEqual([true])
	// The card paints above the scrim: with the scrim's box stretched over the
	// window and hit-testable (its shadow is never hit, and the page it sits in
	// is inert), the card's center still hits the card.
	const above = () =>
		page.evaluate(() => {
			const box = document.querySelector<HTMLElement>(
				'[popover="manual"][aria-hidden="true"]',
			)
			const panel = document.querySelector('[role="dialog"]:not([inert])')
			if (!box || !panel) return false
			const rect = panel.getBoundingClientRect()
			const style = box.style.cssText
			const inert = [...document.querySelectorAll('[inert]')].filter(
				(element) => element.contains(box),
			)
			for (const element of inert) element.removeAttribute('inert')
			box.style.cssText += `; top: 0; left: 0; width: 100vw; height: 100vh;
				pointer-events: auto`
			const corner = document.elementFromPoint(1, 1)
			const hit = document.elementFromPoint(
				rect.left + rect.width / 2,
				rect.top + rect.height / 2,
			)
			box.style.cssText = style
			for (const element of inert) element.setAttribute('inert', '')
			// The stretched box is hit beside the card, so the probe works.
			return corner === box && panel.contains(hit)
		})
	expect(await above()).toBe(true)
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Create')
	await expect.poll(above).toBe(true)
	await button(page, 'Back').click()
	await button(page, 'Skip').click()
	await expect(status(page)).toHaveText('skipped')
	await expect.poll(() => page.evaluate(scrim)).toEqual([false])
	// A second tour shows it again, above nothing and below its card.
	await start(page).click()
	await expect(card(page)).toHaveAccessibleName('Welcome to your workspace')
	expect(await page.evaluate(scrim)).toEqual([true])
	expect(await above()).toBe(true)
})

test('a card playing its exit keeps its own step', async ({ page }) => {
	await openStory(page, story('controls'))
	// Record the title of `selector`'s card every frame until it leaves.
	const watch = (selector: string) =>
		page.evaluate((match) => {
			const element = document.querySelector(match)
			const seen: string[] = []
			Object.assign(window, { tourTitles: seen })
			const sample = () => {
				if (!element?.isConnected || element.hasAttribute('hidden')) return
				const id = element.getAttribute('aria-labelledby')
				seen.push((id && document.getElementById(id)?.textContent) || '')
				requestAnimationFrame(sample)
			}
			sample()
		}, selector)
	const titles = () =>
		page.evaluate(
			() => (window as unknown as { tourTitles: string[] }).tourTitles,
		)
	await start(page).click()
	await expect(card(page)).toHaveAccessibleName('Welcome to your workspace')
	// Forward from the dialog step: the dialog fades out as the target card
	// opens.
	await watch('[role="dialog"]')
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Create')
	await expect
		.poll(async () => await page.locator('[role="dialog"]').count())
		.toBe(1)
	expect(new Set(await titles())).toEqual(
		new Set(['Welcome to your workspace']),
	)
	// Closing the target card: it fades out still titled Create.
	await watch('[role="dialog"]')
	await button(page, 'Close tour').click()
	await expect(page.getByRole('dialog')).toHaveCount(0)
	expect(new Set(await titles())).toEqual(new Set(['Create']))
})

type ExitFrame = {
	x: number
	y: number
	width: number
	height: number
	opacity: number
}

const watchExitRects = (page: Page) =>
	card(page).evaluate((element) => {
		const frames: ExitFrame[] = []
		Object.assign(window, { tourExitRects: frames })
		const sample = () => {
			if (!element.isConnected || element.hasAttribute('hidden')) return
			const r = element.getBoundingClientRect()
			frames.push({
				x: r.x,
				y: r.y,
				width: r.width,
				height: r.height,
				opacity: Number(getComputedStyle(element).opacity),
			})
			requestAnimationFrame(sample)
		}
		requestAnimationFrame(sample)
	})

const readExitRects = (page: Page) =>
	page.evaluate(
		() => (window as unknown as { tourExitRects: ExitFrame[] }).tourExitRects,
	)

const assertStayedOnTarget = (
	frames: ExitFrame[],
	before: { x: number; y: number; width: number; height: number },
	target: { x: number; y: number; width: number; height: number },
) => {
	// Confirm the exit animation itself was sampled (not only pre-click frames).
	expect(frames.some((f) => f.opacity > 0 && f.opacity < 1)).toBe(true)
	for (const frame of frames) {
		const dx = Math.max(
			0,
			frame.x - (target.x + target.width),
			target.x - (frame.x + frame.width),
		)
		const dy = Math.max(
			0,
			frame.y - (target.y + target.height),
			target.y - (frame.y + frame.height),
		)
		// The exit slides/scales a few px in place; it never jumps to (0, 0) or
		// a window corner.
		expect(Math.abs(frame.x - before.x)).toBeLessThanOrEqual(24)
		expect(Math.abs(frame.y - before.y)).toBeLessThanOrEqual(24)
		expect(Math.hypot(dx, dy)).toBeLessThanOrEqual(32)
	}
}

test('a target card stays on its target while exiting on Finish', async ({
	page,
}) => {
	await openStory(page, story('controls'))
	await start(page).click()
	await button(page, 'Next').click()
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Share')
	await expect(card(page)).toHaveCSS('opacity', '1')
	const shareTarget = await page.locator('#tour-share').boundingBox()
	const shareCardBefore = await card(page).boundingBox()
	expect(shareTarget).not.toBeNull()
	expect(shareCardBefore).not.toBeNull()
	await watchExitRects(page)
	await button(page, 'Finish').click()
	await expect(page.getByRole('dialog')).toHaveCount(0)
	assertStayedOnTarget(
		await readExitRects(page),
		shareCardBefore!,
		shareTarget!,
	)
})

test('a target card stays on its target while exiting on Next to a dialog step', async ({
	page,
}) => {
	await openStory(page, story('target-to-dialog'))
	await start(page).click()
	await expect(card(page)).toHaveAccessibleName('Search')
	await expect(card(page)).toHaveCSS('opacity', '1')
	const searchTarget = await page.locator('#tour-search').boundingBox()
	const searchCardBefore = await card(page).boundingBox()
	expect(searchTarget).not.toBeNull()
	expect(searchCardBefore).not.toBeNull()
	await watchExitRects(page)
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('You are set')
	await expect
		.poll(async () => await page.locator('[role="dialog"]').count())
		.toBe(1)
	assertStayedOnTarget(
		await readExitRects(page),
		searchCardBefore!,
		searchTarget!,
	)
})

test('moving between two target steps repositions directly with no intermediate jump', async ({
	page,
}) => {
	type Frame = { x: number; y: number }
	await openStory(page, story('controls'))
	await start(page).click()
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Create')
	await expect(card(page)).toHaveCSS('opacity', '1')
	const createBox = (await card(page).boundingBox())!

	const watchFrames = () =>
		card(page).evaluate((element) => {
			const frames: Frame[] = []
			Object.assign(window, { tourMoveRects: frames })
			let stop = false
			Object.assign(window, {
				tourMoveStop: () => {
					stop = true
				},
			})
			const sample = () => {
				if (stop || !element.isConnected) return
				const r = element.getBoundingClientRect()
				frames.push({ x: r.x, y: r.y })
				requestAnimationFrame(sample)
			}
			requestAnimationFrame(sample)
		})
	const stopAndRead = () =>
		page.evaluate(() => {
			;(window as unknown as { tourMoveStop: () => void }).tourMoveStop()
			return (window as unknown as { tourMoveRects: Frame[] }).tourMoveRects
		})

	await watchFrames()
	await button(page, 'Next').click()
	await expect(card(page)).toHaveAccessibleName('Share')
	const shareBox = (await card(page).boundingBox())!
	const nextFrames = await stopAndRead()
	expect(nextFrames.length).toBeGreaterThan(0)
	for (const f of nextFrames) {
		const nearCreate =
			Math.abs(f.x - createBox.x) <= 24 && Math.abs(f.y - createBox.y) <= 24
		const nearShare =
			Math.abs(f.x - shareBox.x) <= 24 && Math.abs(f.y - shareBox.y) <= 24
		expect(nearCreate || nearShare).toBe(true)
	}

	await watchFrames()
	await button(page, 'Back').click()
	await expect(card(page)).toHaveAccessibleName('Create')
	const backFrames = await stopAndRead()
	expect(backFrames.length).toBeGreaterThan(0)
	for (const f of backFrames) {
		const nearCreate =
			Math.abs(f.x - createBox.x) <= 24 && Math.abs(f.y - createBox.y) <= 24
		const nearShare =
			Math.abs(f.x - shareBox.x) <= 24 && Math.abs(f.y - shareBox.y) <= 24
		expect(nearCreate || nearShare).toBe(true)
	}
})
