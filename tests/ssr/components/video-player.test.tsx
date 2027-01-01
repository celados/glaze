import { renderToString } from '@solidjs/web'
import { describe, expect, test } from 'vitest'

import {
	createVideoPlayerController,
	formatVideoClock,
	parseVttCaptions,
	VideoPlayer,
} from '../../../src/components/video-player'
import { attachVideoPlayer } from '../../../src/motion/fluid/video-player'

describe('VideoPlayer SSR and helpers', () => {
	test('default lazy mode server-renders static shell + poster with preload="none" and no eager src', () => {
		const html = renderToString(() => (
			<VideoPlayer
				src="/demo.mp4"
				poster="/poster.jpg"
				label="Release trailer"
				chapters={[
					{ time: 0, title: 'Intro' },
					{ time: 5, title: 'Features' },
				]}
				captions={[{ start: 0, end: 4, text: 'Welcome to Glaze.' }]}
				defaultCaptions
			/>
		))
		expect(html).toContain('role="region"')
		expect(html).toContain('aria-label="Release trailer"')
		expect(html).toContain('data-slot="video-player"')
		expect(html).toContain('data-activated="false"')
		expect(html).toContain('data-hud-visible="true"')
		expect(html).toContain('data-filmstrip-open="false"')
		expect(html).toContain('<video')
		expect(html).not.toContain('poster="/poster.jpg"')
		expect(html).toContain('data-slot="video-player-poster"')
		expect(html).toContain('src="/poster.jpg"')
		expect(html).toContain('loading="lazy"')
		expect(html).toContain('preload="none"')
		expect(html).not.toContain('src="/demo.mp4"')
		expect(html).toContain('role="slider"')
		expect(html).toContain('aria-label="Seek timeline"')
		expect(html).toContain('Intro')
		expect(html).toContain('Welcome to Glaze.')
		expect(html).toContain('aria-label="Hide captions"')
		expect(html).toContain('aria-label="Playback speed 1x"')
	})

	test('loading="eager" server-renders src and preload="metadata" immediately', () => {
		const html = renderToString(() => (
			<VideoPlayer
				src="/hero.mp4"
				poster="/hero.jpg"
				loading="eager"
				label="Hero video"
			/>
		))
		expect(html).toContain('data-activated="true"')
		expect(html).toContain('src="/hero.mp4"')
		expect(html).toContain('preload="metadata"')
		expect(html).toContain('data-slot="video-player-poster"')
		expect(html).toContain('loading="eager"')
	})

	test('supports localized labels prop while keeping label as region shorthand', () => {
		const html = renderToString(() => (
			<VideoPlayer
				src="/demo.mp4"
				captions={[{ start: 0, end: 2, text: '你好' }]}
				labels={{
					region: '演示播放器',
					play: '播放',
					seekTimeline: '进度条',
					showCaptions: '开启字幕',
					playbackSpeed: (speed) => `倍速 ${speed}×`,
				}}
			/>
		))
		expect(html).toContain('aria-label="演示播放器"')
		expect(html).toContain('aria-label="播放"')
		expect(html).toContain('aria-label="进度条"')
		expect(html).toContain('aria-label="开启字幕"')
		expect(html).toContain('aria-label="倍速 1×"')

		const withOverride = renderToString(() => (
			<VideoPlayer
				src="/demo.mp4"
				label="首页主视频"
				labels={{ region: '演示播放器' }}
			/>
		))
		expect(withOverride).toContain('aria-label="首页主视频"')
	})

	test('createVideoPlayerController is safe to create and call unattached during SSR', async () => {
		const controller = createVideoPlayerController()
		expect(controller.currentTime).toBe(0)
		expect(controller.duration).toBe(0)
		expect(controller.isPlaying).toBe(false)
		controller.seekTo(5, { play: true })
		controller.pause()
		controller.togglePlay()
		controller.returnToBookmark()
		await expect(controller.play()).resolves.toBeUndefined()
		const html = renderToString(() => (
			<VideoPlayer controller={controller} src="/demo.mp4" />
		))
		expect(html).toContain('data-slot="video-player"')
	})

	test('forwards native attributes and hides captions toggle when no captions are provided', () => {
		const html = renderToString(() => (
			<VideoPlayer
				id="hero-video"
				data-testid="hero-video"
				src="/clip.mp4"
				aspectRatio="16 / 9"
			/>
		))
		expect(html).toContain('id="hero-video"')
		expect(html).toContain('data-testid="hero-video"')
		expect(html).not.toContain('aria-label="Show captions"')
		expect(html).not.toContain('aria-label="Hide captions"')
	})

	test('formatVideoClock handles seconds, minutes, hours and invalid input', () => {
		expect(formatVideoClock(-5)).toBe('0:00')
		expect(formatVideoClock(Number.NaN)).toBe('0:00')
		expect(formatVideoClock(0)).toBe('0:00')
		expect(formatVideoClock(9)).toBe('0:09')
		expect(formatVideoClock(65)).toBe('1:05')
		expect(formatVideoClock(3661)).toBe('1:01:01')
	})

	test('parseVttCaptions parses WebVTT cues and strips HTML tags', () => {
		const vtt = `WEBVTT

00:00:01.000 --> 00:00:03.500
<b>Hello</b> world

00:04.000 --> 00:06.250 align:middle
Second line
continues here
`
		expect(parseVttCaptions(vtt)).toEqual([
			{ start: 1, end: 3.5, text: 'Hello world' },
			{ start: 4, end: 6.25, text: 'Second line continues here' },
		])
	})

	test('attachVideoPlayer invalidates in-flight thumbnails on cached source switch and handles partial thumbnail failures', () => {
		const originalDocument = globalThis.document
		const originalWindow = globalThis.window
		const originalImage = globalThis.Image
		const originalCanvas = globalThis.HTMLCanvasElement
		const drawn: unknown[] = []

		class FakeImage {
			decoding = ''
			naturalWidth = 160
			naturalHeight = 100
			onload: (() => void) | null = null
			onerror: (() => void) | null = null
			#src = ''
			set src(value: string) {
				this.#src = value
				createdImages.push(this)
			}
			get src() {
				return this.#src
			}
		}

		const createdImages: FakeImage[] = []
		const fakeCtx = {
			setTransform() {},
			clearRect() {},
			fillRect() {},
			createLinearGradient: () => ({ addColorStop() {} }),
			drawImage(img: unknown) {
				drawn.push(img)
			},
			fillStyle: '',
		}
		const fakeStrip = {
			width: 0,
			height: 0,
			style: { opacity: '' },
			getBoundingClientRect: () => ({ width: 320, height: 38 }),
			getContext: () => fakeCtx,
		}
		const fakeRoot = {
			querySelector(selector: string) {
				if (selector === '[data-slot="video-player-filmstrip"]')
					return fakeStrip
				return null
			},
		} as unknown as HTMLElement

		Object.assign(globalThis, {
			document: {
				hidden: false,
				addEventListener() {},
				removeEventListener() {},
			},
			window: {
				devicePixelRatio: 1,
				location: { href: 'https://example.com/' },
				matchMedia: () => ({
					matches: true,
					addEventListener() {},
					removeEventListener() {},
				}),
			},
			Image: FakeImage,
			HTMLCanvasElement: class FakeCanvas {},
		})

		try {
			// Load source B into cache (with 2nd image failing -> partial success must still commit).
			const handle = attachVideoPlayer(fakeRoot, {
				src: 'https://example.com/b.mp4',
				thumbnails: [
					'https://example.com/b1.jpg',
					'https://example.com/b2.jpg',
				],
			})
			expect(createdImages).toHaveLength(2)
			createdImages[0]!.onload?.()
			createdImages[1]!.onerror?.()
			expect(drawn.some((img) => img === createdImages[0])).toBe(true)
			expect(createdImages[0]!.onload).toBeNull()
			expect(createdImages[1]!.onerror).toBeNull()

			// Switch to source A (starts loading), then immediately switch back to cached B.
			handle.syncSource(
				'https://example.com/a.mp4',
				['https://example.com/a1.jpg'],
				6,
			)
			const imgA = createdImages[2]!
			expect(imgA.src).toBe('https://example.com/a1.jpg')
			drawn.length = 0

			handle.syncSource(
				'https://example.com/b.mp4',
				['https://example.com/b1.jpg', 'https://example.com/b2.jpg'],
				6,
			)
			// Switching back to cached B must clear imgA's handlers so late A load never overwrites B.
			expect(imgA.onload).toBeNull()
			expect(imgA.onerror).toBeNull()
			imgA.onload?.()
			expect(drawn.every((img) => img === createdImages[0])).toBe(true)

			handle.destroy()
		} finally {
			Object.assign(globalThis, {
				document: originalDocument,
				window: originalWindow,
				Image: originalImage,
				HTMLCanvasElement: originalCanvas,
			})
		}
	})
})
