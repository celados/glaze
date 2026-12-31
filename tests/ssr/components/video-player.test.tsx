import { renderToString } from '@solidjs/web'
import { describe, expect, test } from 'vitest'

import {
	formatVideoClock,
	parseVttCaptions,
	VideoPlayer,
} from '../../../src/components/video-player'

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
		expect(html).toContain('poster="/poster.jpg"')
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
})
