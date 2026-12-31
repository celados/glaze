import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import type {
	VideoCaption,
	VideoChapter,
} from '../../src/components/video-player'

import { VideoPlayer } from '../../src/components/video-player'
import demoVideoUrl from '../assets/video-player/demo.mp4'
import posterUrl from '../assets/video-player/poster.jpg'

const styles = stylex.create({
	frame: {
		width: 640,
		maxWidth: '100%',
	},
})

export const DEMO_CHAPTERS: readonly VideoChapter[] = [
	{ time: 0, title: 'Opening' },
	{ time: 3, title: 'Filmstrip Scrubber' },
	{ time: 6, title: 'Return Bookmark' },
	{ time: 9, title: 'Bayer Buffering' },
]

export const DEMO_CAPTIONS: readonly VideoCaption[] = [
	{
		start: 0,
		end: 3,
		text: 'At rest, a 3px hairline segmented by chapter micro-gaps.',
	},
	{
		start: 3,
		end: 6,
		text: 'Hover or scrub to spring open the 38px optical filmstrip and loupe.',
	},
	{
		start: 6,
		end: 9,
		text: 'Jumps over 2.5s leave an amber return bookmark — press B to jump back.',
	},
	{
		start: 9,
		end: 12,
		text: 'Buffering breathes through an 8×8 Bayer veil at 0% CPU when idle.',
	},
]

export function VideoPlayerDefault(props: {
	defaultCaptions?: boolean
	aspectRatio?: string
	chapters?: readonly VideoChapter[]
	captions?: readonly VideoCaption[]
	muted?: boolean
	sound?: boolean
	label?: string
}) {
	return (
		<div {...stylex.props(styles.frame)}>
			<VideoPlayer
				src={demoVideoUrl}
				poster={posterUrl}
				chapters={props.chapters ?? DEMO_CHAPTERS}
				captions={props.captions ?? DEMO_CAPTIONS}
				defaultCaptions={props.defaultCaptions}
				aspectRatio={props.aspectRatio}
				muted={props.muted ?? true}
				sound={props.sound}
				label={props.label ?? 'Product walkthrough'}
			/>
		</div>
	)
}

export function VideoPlayerMinimal() {
	return (
		<div {...stylex.props(styles.frame)}>
			<VideoPlayer
				src={demoVideoUrl}
				poster={posterUrl}
				aspectRatio="16 / 9"
				muted
				label="Widescreen preview"
			/>
		</div>
	)
}

export function VideoPlayerErrorState() {
	// Invalid inline data URI triggers <video> error with zero network 404 noise.
	const [src, setSrc] = createSignal('data:video/mp4;base64,AAAA')
	return (
		<div {...stylex.props(styles.frame)}>
			<VideoPlayer
				src={src()}
				muted
				label="Broken media"
				onRetry={() => setSrc(demoVideoUrl)}
			/>
		</div>
	)
}
