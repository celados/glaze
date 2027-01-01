import type { Page } from '@playwright/test'

import { expect, test } from '@playwright/test'

import { detachedElements, skipOnDevServer } from './leaks'
import { collectErrors, openStory, switchStory } from './story'

const story = (name: string) => `fluid-video-player--${name}`

async function open(page: Page, name: string) {
	const errors = collectErrors(page)
	await openStory(page, story(name))
	return () => expect(errors).toEqual([])
}

test('loads real media metadata, toggles playback and updates speed and captions', async ({
	page,
}) => {
	const done = await open(page, 'default')
	const region = page.getByRole('region', { name: 'Product walkthrough' })
	await expect(region).toBeVisible()

	// Wait until the real 12s demo.mp4 metadata arrives.
	const slider = region.getByRole('slider', { name: 'Seek timeline' })
	await expect
		.poll(async () => Number(await slider.getAttribute('aria-valuemax')))
		.toBeGreaterThanOrEqual(11)

	// Toggle captions on -> first cue appears at 0:00.
	const ccBtn = region.getByRole('button', { name: 'Show captions' })
	await ccBtn.click()
	await expect(
		region.getByRole('button', { name: 'Hide captions' }),
	).toHaveAttribute('aria-pressed', 'true')
	await expect(
		region.getByText(
			'At rest, a 3px hairline segmented by chapter micro-gaps.',
		),
	).toBeVisible()

	// Cycle playback speed 1x -> 1.25x -> 1.5x.
	await region.getByRole('button', { name: 'Playback speed 1x' }).click()
	await expect(
		region.getByRole('button', { name: 'Playback speed 1.25x' }),
	).toBeVisible()
	const playbackRate = await region
		.locator('[data-slot="video-player-video"]')
		.evaluate((el: HTMLVideoElement) => el.playbackRate)
	expect(playbackRate).toBe(1.25)

	// Play and pause via button.
	await region.getByRole('button', { name: 'Play', exact: true }).click()
	await expect(
		region.getByRole('button', { name: 'Pause', exact: true }),
	).toBeVisible()
	await region.getByRole('button', { name: 'Pause', exact: true }).click()
	await expect(
		region.getByRole('button', { name: 'Play', exact: true }),
	).toBeVisible()
	done()
})

test('hovering scrubber springs open the 38px optical filmstrip and loupe, and seeking >2.5s creates a return bookmark', async ({
	page,
}) => {
	const done = await open(page, 'default')
	const region = page.getByRole('region', { name: 'Product walkthrough' })
	const slider = region.getByRole('slider', { name: 'Seek timeline' })
	const railBox = region.locator('[data-slot="video-player-rail-box"]')
	const loupe = region.locator('[data-slot="video-player-loupe"]')

	await expect
		.poll(async () => Number(await slider.getAttribute('aria-valuemax')))
		.toBeGreaterThanOrEqual(11)

	// At rest, rail is a 3px hairline.
	const restHeight = await railBox.evaluate(
		(el) => el.getBoundingClientRect().height,
	)
	expect(restHeight).toBeLessThanOrEqual(5)

	// Hover near 65% of the scrubber -> springs open to ~38px and loupe reveals.
	const box = await slider.boundingBox()
	expect(box).not.toBeNull()
	await page.mouse.move(box!.x + box!.width * 0.65, box!.y + box!.height - 4)
	await expect(slider).toHaveAttribute('data-filmstrip-open', 'true')
	await expect
		.poll(() => railBox.evaluate((el) => el.getBoundingClientRect().height))
		.toBeGreaterThan(34)
	await expect
		.poll(() =>
			loupe.evaluate((el) => Number.parseFloat(getComputedStyle(el).opacity)),
		)
		.toBeGreaterThan(0.9)

	// Click at ~65% (~7.8s, >2.5s jump from 0s) -> leaves return-to-0:00 bookmark.
	await page.mouse.down()
	await page.mouse.up()
	const bookmark = region.getByRole('button', { name: 'Return to 0:00' })
	await expect(bookmark).toBeVisible()
	await expect
		.poll(async () => Number(await slider.getAttribute('aria-valuenow')))
		.toBeGreaterThanOrEqual(6)

	// Press 'b' on the player region to jump back to 0:00 and clear bookmark.
	await region.focus()
	await page.keyboard.press('b')
	await expect(bookmark).toHaveCount(0)
	await expect
		.poll(async () => Number(await slider.getAttribute('aria-valuenow')))
		.toBeLessThanOrEqual(1)
	done()
})

test('keyboard shortcuts seek, toggle mute, toggle captions and jump to percentages', async ({
	page,
}) => {
	const done = await open(page, 'default')
	const region = page.getByRole('region', { name: 'Product walkthrough' })
	const slider = region.getByRole('slider', { name: 'Seek timeline' })

	await expect
		.poll(async () => Number(await slider.getAttribute('aria-valuemax')))
		.toBeGreaterThanOrEqual(11)

	await region.focus()
	// Press '5' -> jumps to 50% (~6s).
	await page.keyboard.press('5')
	await expect
		.poll(async () => Number(await slider.getAttribute('aria-valuenow')))
		.toBeGreaterThanOrEqual(5)
	// Return bookmark should appear for the jump from 0:00.
	await expect(
		region.getByRole('button', { name: 'Return to 0:00' }),
	).toBeVisible()

	// Press 'm' -> toggles mute (starts muted with volume 0 -> restores audible volume).
	await expect(
		region.getByRole('button', { name: 'Unmute', exact: true }),
	).toBeVisible()
	await page.keyboard.press('m')
	await expect(
		region.getByRole('button', { name: 'Mute', exact: true }),
	).toBeVisible()
	const audioState = await region
		.locator('[data-slot="video-player-video"]')
		.evaluate((el: HTMLVideoElement) => ({
			muted: el.muted,
			volume: el.volume,
		}))
	expect(audioState.muted).toBe(false)
	expect(audioState.volume).toBeGreaterThan(0)

	// Press 'c' -> enables captions.
	await page.keyboard.press('c')
	await expect(
		region.getByRole('button', { name: 'Hide captions' }),
	).toHaveAttribute('aria-pressed', 'true')
	done()
})

test('keyboard focus preserves native button Space and APG slider arrows, and narrow 320px center click plays', async ({
	page,
}) => {
	const done = await open(page, 'default')
	const region = page.getByRole('region', { name: 'Product walkthrough' })
	const slider = region.getByRole('slider', { name: 'Seek timeline' })

	await expect
		.poll(async () => Number(await slider.getAttribute('aria-valuemax')))
		.toBeGreaterThanOrEqual(11)

	// Space on Captions button toggles captions without starting playback.
	const ccBtn = region.getByRole('button', { name: 'Show captions' })
	await ccBtn.focus()
	await page.keyboard.press(' ')
	await expect(
		region.getByRole('button', { name: 'Hide captions' }),
	).toHaveAttribute('aria-pressed', 'true')
	await expect(
		region.getByRole('button', { name: 'Play', exact: true }),
	).toBeVisible()

	// ArrowUp on the seek slider seeks forward (+5s) instead of unmuting volume.
	await slider.focus()
	await page.keyboard.press('ArrowUp')
	await expect
		.poll(async () => Number(await slider.getAttribute('aria-valuenow')))
		.toBeGreaterThanOrEqual(4)
	await expect(
		region.getByRole('button', { name: 'Unmute', exact: true }),
	).toBeVisible()

	// Narrow 320px player: center click still reaches stage and starts playback.
	await region.evaluate((el) => {
		const host = el.parentElement as HTMLElement | null
		if (host) host.style.width = '320px'
	})
	const box = await region.boundingBox()
	expect(box).not.toBeNull()
	expect(box!.width).toBeLessThanOrEqual(322)
	await page.mouse.click(box!.x + box!.width * 0.5, box!.y + box!.height * 0.5)
	await expect(
		region.getByRole('button', { name: 'Pause', exact: true }),
	).toBeVisible()
	done()
})

test('load error shows alert overlay and Retry recovers the media', async ({
	page,
}) => {
	const done = await open(page, 'load-error')
	const region = page.getByRole('region', { name: 'Broken media' })
	await expect(region.getByRole('alert')).toBeVisible()
	await expect(region.getByText('Video failed to load.')).toBeVisible()
	await region.getByRole('button', { name: 'Retry' }).click()
	await expect(region.getByRole('alert')).toHaveCount(0)
	const slider = region.getByRole('slider', { name: 'Seek timeline' })
	await expect
		.poll(async () => Number(await slider.getAttribute('aria-valuemax')))
		.toBeGreaterThanOrEqual(11)
	done()
})

test('reduced motion opens the filmstrip rail immediately without spring wait', async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	const done = await open(page, 'default')
	const region = page.getByRole('region', { name: 'Product walkthrough' })
	const slider = region.getByRole('slider', { name: 'Seek timeline' })
	const railBox = region.locator('[data-slot="video-player-rail-box"]')
	const box = await slider.boundingBox()
	expect(box).not.toBeNull()
	await page.mouse.move(box!.x + box!.width * 0.5, box!.y + box!.height - 4)
	await expect(slider).toHaveAttribute('data-filmstrip-open', 'true')
	await expect
		.poll(() => railBox.evaluate((el) => el.getBoundingClientRect().height))
		.toBeGreaterThanOrEqual(37)
	done()
})

test('lazy player stays unactivated below the fold with lazy img poster until scrolled into view', async ({
	page,
}) => {
	const done = await open(page, 'lazy-below-fold')
	const region = page.getByRole('region', { name: 'Below the fold video' })
	const video = region.locator('[data-slot="video-player-video"]')
	const poster = region.locator('[data-slot="video-player-poster"]')
	await expect(region).toHaveAttribute('data-activated', 'false')
	await expect(video).toHaveAttribute('preload', 'none')
	expect(await video.getAttribute('src')).toBeNull()
	expect(await video.getAttribute('poster')).toBeNull()
	await expect(poster).toHaveAttribute('loading', 'lazy')

	// Scroll the player into view -> activates media + loads 12s metadata.
	await region.scrollIntoViewIfNeeded()
	await expect(region).toHaveAttribute('data-activated', 'true')
	await expect(video).toHaveAttribute('preload', 'metadata')
	expect(await video.getAttribute('src')).toBeTruthy()
	const slider = region.getByRole('slider', { name: 'Seek timeline' })
	await expect
		.poll(async () => Number(await slider.getAttribute('aria-valuemax')))
		.toBeGreaterThanOrEqual(11)

	// Playing dismisses the poster overlay cleanly.
	await region.getByRole('button', { name: 'Play', exact: true }).click()
	await expect(poster).toHaveCount(0)
	done()
})

test('external controller seeks and plays chapters, creates bookmark, and pauses playback', async ({
	page,
}) => {
	const done = await open(page, 'external-controller')
	const region = page.getByRole('region', { name: 'Controlled walkthrough' })
	const slider = region.getByRole('slider', { name: 'Seek timeline' })
	const poster = region.locator('[data-slot="video-player-poster"]')
	await expect(poster).toBeVisible()

	// Click external chapter button ("0:06 Return Bookmark") -> seeks to 6s and starts playing.
	await page.getByRole('button', { name: '0:06 Return Bookmark' }).click()
	await expect
		.poll(async () => Number(await slider.getAttribute('aria-valuenow')))
		.toBeGreaterThanOrEqual(5)
	await expect(poster).toHaveCount(0)
	await expect(
		region.getByRole('button', { name: 'Pause', exact: true }),
	).toBeVisible()
	await expect(
		region.getByRole('button', { name: 'Return to 0:00' }),
	).toBeVisible()

	// Pause via external Play/Pause button (last Pause button outside region).
	const externalPause = page.locator('button', { hasText: /^Pause$/ }).first()
	await externalPause.click()
	await expect(
		region.getByRole('button', { name: 'Play', exact: true }),
	).toBeVisible()
	done()
})

test('localized labels apply to controls, scrubber, captions and speed', async ({
	page,
}) => {
	const done = await open(page, 'localized')
	const region = page.getByRole('region', { name: '产品演示视频' })
	await expect(region).toBeVisible()
	const slider = region.getByRole('slider', { name: '播放进度' })
	await expect
		.poll(async () => Number(await slider.getAttribute('aria-valuemax')))
		.toBeGreaterThanOrEqual(11)

	await region.getByRole('button', { name: '开启字幕' }).click()
	await expect(
		region.getByRole('button', { name: '关闭字幕' }),
	).toHaveAttribute('aria-pressed', 'true')
	await region.getByRole('button', { name: '播放倍速 1×' }).click()
	await expect(
		region.getByRole('button', { name: '播放倍速 1.25×' }),
	).toBeVisible()
	await region.getByRole('button', { name: '播放', exact: true }).click()
	await expect(
		region.getByRole('button', { name: '暂停', exact: true }),
	).toBeVisible()
	done()
})

test('an unmounted video player leaves no detached elements behind', async ({
	page,
}) => {
	const done = await open(page, 'default')
	await skipOnDevServer(page)
	await switchStory(page, 'fluid-button--variants')
	await page.waitForFunction(
		() => !document.querySelector('[data-slot="video-player"]'),
	)
	await expect
		.poll(() => detachedElements(page, '[data-slot="video-player"]'))
		.toBe(0)
	done()
})

test('the controls hide again after keyboard focus leaves them during playback', async ({
	page,
}) => {
	const done = await open(page, 'default')
	const region = page.getByRole('region', { name: 'Product walkthrough' })
	await region.getByRole('button', { name: 'Play', exact: true }).focus()
	await page.keyboard.press('Enter')
	const pause = region.getByRole('button', { name: 'Pause', exact: true })
	await expect(pause).toBeFocused()
	await expect(region).toHaveAttribute('data-hud-visible', 'true')

	await pause.evaluate((button: HTMLElement) => button.blur())
	await expect(region).toHaveAttribute('data-hud-visible', 'false')
	done()
})
