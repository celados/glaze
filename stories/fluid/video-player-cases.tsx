import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import type {
	VideoCaption,
	VideoChapter,
	VideoPlayerLabels,
} from '../../src/components/video-player'

import { Button } from '../../src/components/button'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '../../src/components/scroll-area'
import {
	createVideoPlayerController,
	formatVideoClock,
	VideoPlayer,
} from '../../src/components/video-player'
import { colors, shape, size } from '../../src/styles/tokens.stylex'
// The static Storybook Worker returns 200 to byte-range requests. Keep the
// small seekable fixture in this story chunk so scrubbing works there too.
import demoVideoUrl from '../assets/video-player/demo.mp4?inline'
import posterUrl from '../assets/video-player/poster.jpg'

const styles = stylex.create({
	frame: {
		width: 640,
		maxWidth: '100%',
	},
	scrollBox: {
		width: 640,
		maxWidth: '100%',
		height: 460,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
	},
	scrollContent: {
		padding: 16,
	},
	scrollHint: {
		margin: 0,
		fontSize: size.body,
		lineHeight: size.bodyLine,
		color: colors.mutedForeground,
	},
	spacer: {
		height: 1200,
	},
	stack: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
	},
	chapterBar: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		gap: 8,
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

export function VideoPlayerBelowFold() {
	return (
		<ScrollArea styles={styles.scrollBox}>
			<ScrollAreaViewport role="region" aria-label="Lazy video scroll demo">
				<ScrollAreaContent styles={styles.scrollContent}>
					<p {...stylex.props(styles.scrollHint)}>
						Scroll down to bring the lazy VideoPlayer into view. Until it nears
						the viewport, the player keeps preload="none" and loads no media or
						motion engine.
					</p>
					<div aria-hidden="true" {...stylex.props(styles.spacer)} />
					<VideoPlayer
						src={demoVideoUrl}
						poster={posterUrl}
						chapters={DEMO_CHAPTERS}
						muted
						label="Below the fold video"
					/>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
		</ScrollArea>
	)
}

export function VideoPlayerWithController() {
	const controller = createVideoPlayerController()
	const [playing, setPlaying] = createSignal(false)
	return (
		<div {...stylex.props(styles.frame, styles.stack)}>
			<VideoPlayer
				controller={controller}
				src={demoVideoUrl}
				poster={posterUrl}
				chapters={DEMO_CHAPTERS}
				muted
				label="Controlled walkthrough"
				onPlayChange={setPlaying}
			/>
			<div {...stylex.props(styles.chapterBar)}>
				<For each={DEMO_CHAPTERS}>
					{(chapter) => (
						<Button
							size="compact"
							variant="secondary"
							label={`${formatVideoClock(chapter.time)} ${chapter.title}`}
							onClick={() => controller.seekTo(chapter.time, { play: true })}
						/>
					)}
				</For>
				<Button
					size="compact"
					variant="ghost"
					label={playing() ? 'Pause' : 'Play'}
					onClick={() => (playing() ? controller.pause() : controller.play())}
				/>
			</div>
		</div>
	)
}

const ZH_LABELS: Partial<VideoPlayerLabels> = {
	region: '产品演示视频',
	play: '播放',
	pause: '暂停',
	replay: '重播',
	mute: '静音',
	unmute: '取消静音',
	volume: '音量',
	seekTimeline: '播放进度',
	seekValueText: (current, total, chapter) =>
		`${current} / ${total}${chapter ? `，${chapter}` : ''}`,
	preview: '预览',
	captions: '字幕',
	showCaptions: '开启字幕',
	hideCaptions: '关闭字幕',
	playbackSpeed: (speed) => `播放倍速 ${speed}×`,
	pictureInPicture: '画中画',
	enterFullscreen: '进入全屏',
	exitFullscreen: '退出全屏',
	returnToBookmark: (time) => `返回 ${time}`,
	returnedToBookmark: (time) => `已返回 ${time}`,
	loadError: '视频加载失败。',
	retry: '重试',
}

export function VideoPlayerLocalized() {
	return (
		<div {...stylex.props(styles.frame)}>
			<VideoPlayer
				src={demoVideoUrl}
				poster={posterUrl}
				chapters={DEMO_CHAPTERS}
				captions={DEMO_CAPTIONS}
				labels={ZH_LABELS}
				muted
			/>
		</div>
	)
}
