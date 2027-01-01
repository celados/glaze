import type { JSX } from '@solidjs/web'

import {
	createEffect,
	createMemo,
	createSignal,
	For,
	omit,
	onSettled,
	Show,
} from 'solid-js'

import type {
	VideoCaption,
	VideoChapter,
	VideoPlayerMotionHandle,
	VideoUiSound,
} from '../motion/fluid/video-player'
import type { StyleArg } from '../stylex/compose'

import { chain, mergeStyle } from '../stylex/compose'
import { videoPlayerStyle } from '../stylex/video-player'
import {
	IconCaptions,
	IconMaximize,
	IconMinimize,
	IconPause,
	IconPictureInPicture2,
	IconPlay,
	IconRotateCcw,
	IconUndo2,
	IconVolume2,
	IconVolumeX,
} from './icons'

// Hairline-to-filmstrip optical video player.
// Derived from Hairline UI `video-player` (MIT License, Copyright (c) 2026
// Hairline UI; vendor/hairline-ui-LICENSE) and built on Glaze's public layers:
// `stylex/video-player` (visuals), `motion/video-player` (dynamically imported
// on viewport activation: filmstrip spring, frame extractor, loupe, Bayer
// buffering veil, 60fps playhead sync, Web Audio ticks).
//
// SSR & viewport-lazy model:
//   - With `loading="lazy"` (default, unless `autoPlay` is true), SSR and
//     initial hydration render the static visual shell + poster frame with
//     `preload="none"` and no `src` on `<video>`, keeping 1:1 DOM parity with
//     zero hydration mismatch, zero video network traffic and zero canvas/audio
//     JS loaded while off-screen.
//   - Entering the viewport (200px margin) or any direct user interaction
//     activates media loading and dynamically imports `../motion/fluid/video-player`.
//   - Client-side filmstrip extraction is deferred further until first HUD or
//     scrubber interaction so simple playback never downloads the media twice.

export const VIDEO_PLAYER_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const

/** Options for {@link VideoPlayerController.seekTo}. */
export type VideoPlayerSeekOptions = {
	/**
	 * Record a return-to-spot bookmark when the jump exceeds 2.5 seconds.
	 * @default true
	 */
	bookmark?: boolean
	/**
	 * Start playback after seeking (activates lazy media synchronously so it
	 * works inside an external button's click gesture).
	 * @default false
	 */
	play?: boolean
}

/**
 * Imperative handle created by {@link createVideoPlayerController} and passed
 * to `<VideoPlayer controller={…} />`. Safe to create and call during SSR or
 * before mount (unattached calls are no-ops).
 */
export type VideoPlayerController = {
	/** Start or resume playback (activates lazy media synchronously if needed). */
	play(): Promise<void>
	/** Pause playback. */
	pause(): void
	/** Toggle between playing and paused. */
	togglePlay(): void
	/**
	 * Seek to `time` in seconds. If media metadata has not arrived yet, the
	 * seek is queued and applied as soon as metadata loads.
	 */
	seekTo(time: number, options?: VideoPlayerSeekOptions): void
	/** Jump back to the active return-to-spot bookmark, if any. */
	returnToBookmark(): void
	/** Current playback position in seconds (non-reactive snapshot). */
	readonly currentTime: number
	/** Media duration in seconds, or `0` before metadata loads (non-reactive snapshot). */
	readonly duration: number
	/** Whether playback is currently active (non-reactive snapshot). */
	readonly isPlaying: boolean
}

type VideoPlayerControllerTarget = {
	play: () => Promise<void>
	pause: () => void
	togglePlay: () => void
	seekTo: (time: number, options?: VideoPlayerSeekOptions) => void
	returnToBookmark: () => void
	getCurrentTime: () => number
	getDuration: () => number
	getIsPlaying: () => boolean
}

const controllerTargets = new WeakMap<
	VideoPlayerController,
	VideoPlayerControllerTarget
>()

/**
 * Creates an imperative controller for `<VideoPlayer controller={…} />`.
 * Mirrors Glaze's `create<Name>Controller()` convention so external chapter
 * lists or custom controls can seek, play and pause without querying the DOM.
 */
export function createVideoPlayerController(): VideoPlayerController {
	const controller: VideoPlayerController = {
		play: () => controllerTargets.get(controller)?.play() ?? Promise.resolve(),
		pause: () => {
			controllerTargets.get(controller)?.pause()
		},
		togglePlay: () => {
			controllerTargets.get(controller)?.togglePlay()
		},
		seekTo: (time, options) => {
			controllerTargets.get(controller)?.seekTo(time, options)
		},
		returnToBookmark: () => {
			controllerTargets.get(controller)?.returnToBookmark()
		},
		get currentTime() {
			return controllerTargets.get(controller)?.getCurrentTime() ?? 0
		},
		get duration() {
			return controllerTargets.get(controller)?.getDuration() ?? 0
		},
		get isPlaying() {
			return controllerTargets.get(controller)?.getIsPlaying() ?? false
		},
	}
	return controller
}

/** Localizable UI, screen-reader and error labels for `<VideoPlayer>`. */
export type VideoPlayerLabels = {
	/** Fallback accessible name for the root region when `label` is omitted. */
	region: string
	play: string
	pause: string
	replay: string
	mute: string
	unmute: string
	volume: string
	seekTimeline: string
	/** Formats the seek slider's `aria-valuetext` from formatted timestamps and optional chapter title. */
	seekValueText: (current: string, duration: string, chapter?: string) => string
	/** Fallback loupe heading when no chapters are supplied. */
	preview: string
	/** `<track>` label for WebVTT captions. */
	captions: string
	showCaptions: string
	hideCaptions: string
	/** Accessible label and live announcement for playback speed (e.g. `"Playback speed 1.25x"`). */
	playbackSpeed: (speed: number) => string
	pictureInPicture: string
	enterFullscreen: string
	exitFullscreen: string
	/** Accessible label for the return-to-spot bookmark pill (e.g. `"Return to 0:04"`). */
	returnToBookmark: (time: string) => string
	/** Live-region announcement after jumping back to the bookmark. */
	returnedToBookmark: (time: string) => string
	loadError: string
	retry: string
}

export const DEFAULT_VIDEO_PLAYER_LABELS: Readonly<VideoPlayerLabels> = {
	region: 'Video player',
	play: 'Play',
	pause: 'Pause',
	replay: 'Replay',
	mute: 'Mute',
	unmute: 'Unmute',
	volume: 'Volume',
	seekTimeline: 'Seek timeline',
	seekValueText: (current, duration, chapter) =>
		`${current} of ${duration}${chapter ? `, ${chapter}` : ''}`,
	preview: 'Preview',
	captions: 'Captions',
	showCaptions: 'Show captions',
	hideCaptions: 'Hide captions',
	playbackSpeed: (speed) => `Playback speed ${speed}x`,
	pictureInPicture: 'Picture in picture',
	enterFullscreen: 'Enter fullscreen',
	exitFullscreen: 'Exit fullscreen',
	returnToBookmark: (time) => `Return to ${time}`,
	returnedToBookmark: (time) => `Returned to ${time}`,
	loadError: 'Video failed to load.',
	retry: 'Retry',
}

export function formatVideoClock(seconds: number): string {
	if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
	const whole = Math.floor(seconds)
	const h = Math.floor(whole / 3600)
	const m = Math.floor((whole % 3600) / 60)
	const s = whole % 60
	if (h > 0)
		return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
	return `${m}:${String(s).padStart(2, '0')}`
}

function parseVttTime(raw: string): number {
	const parts = raw.trim().replace(',', '.').split(':').map(Number)
	if (parts.some((n) => !Number.isFinite(n))) return 0
	if (parts.length === 3) return parts[0]! * 3600 + parts[1]! * 60 + parts[2]!
	if (parts.length === 2) return parts[0]! * 60 + parts[1]!
	return parts[0] ?? 0
}

export function parseVttCaptions(vtt: string): VideoCaption[] {
	const blocks = vtt.replace(/\r\n/g, '\n').split(/\n{2,}/)
	const cues: VideoCaption[] = []
	for (const block of blocks) {
		const lines = block.trim().split('\n')
		const timeIdx = lines.findIndex((line) => line.includes('-->'))
		if (timeIdx === -1) continue
		const [startRaw = '0', endRaw = '0'] = lines[timeIdx]!.split('-->')
		const start = parseVttTime(startRaw)
		const end = parseVttTime((endRaw.trim().split(/\s+/)[0] ?? '0').trim())
		const text = lines
			.slice(timeIdx + 1)
			.join(' ')
			.replace(/<[^>]+>/g, '')
			.trim()
		if (text && end > start) cues.push({ start, end, text })
	}
	return cues
}

type VideoPlayerMotionModule = typeof import('../motion/fluid/video-player')

type VideoPlayerOwn = {
	/** Video URL (MP4 / WebM). */
	src: string
	/** Optional poster image URL shown before first playback. */
	poster?: string
	/**
	 * When media and the client-side motion/canvas engine activate.
	 * `'lazy'` (default, unless `autoPlay` is true) renders the static shell and
	 * poster during SSR and defers media loading + dynamic engine import until
	 * the player nears the viewport (200px) or receives interaction; `'eager'`
	 * attaches immediately.
	 * @default "lazy"
	 */
	loading?: 'lazy' | 'eager'
	/** Chapter markers rendered as hairline gaps along the timeline and named in the scrub loupe. */
	chapters?: readonly VideoChapter[]
	/** Inline timed captions rendered above the controls bar. */
	captions?: readonly VideoCaption[]
	/** Standard WebVTT (.vtt) captions URL (parsed client-side if CORS permits, plus native `<track>`). */
	captionSrc?: string
	/** Pre-generated thumbnail image URLs distributed across the timeline (fallback for non-CORS videos). */
	thumbnails?: readonly string[]
	/** Number of frames to extract into the client-side filmstrip cache. @default 10 */
	filmstripFrames?: number
	/** CSS aspect-ratio for the frame before metadata arrives. @default "16 / 10" */
	aspectRatio?: string
	/** Start muted (required by browsers when `autoPlay` is true). @default false */
	muted?: boolean
	/** Attempt automatic playback on mount (implies `loading="eager"`). @default false */
	autoPlay?: boolean
	/** Loop playback at end. @default false */
	loop?: boolean
	/** Initial captions visibility when captions are provided. @default false */
	defaultCaptions?: boolean
	/** Accessible name describing the video region (shorthand overriding `labels.region`). @default "Video player" */
	label?: string
	/** Partial override map for all control, screen-reader and error labels (defaults to English). */
	labels?: Partial<VideoPlayerLabels>
	/** Optional imperative controller created via {@link createVideoPlayerController}. */
	controller?: VideoPlayerController
	/** Opt-in quiet Web Audio ticks on seek, bookmark return and speed change. @default false */
	sound?: boolean
	/** Called when playback starts, pauses or ends. */
	onPlayChange?: (playing: boolean) => void
	/** Called as playback time updates. */
	onTimeChange?: (currentTime: number, duration: number) => void
	/** Optional host retry handler when the video source fails to load. */
	onRetry?: () => void
	/** StyleX overrides for the root container, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * Native attributes and handlers land on the root `<div>` region (`id`,
 * `data-*`, `aria-*`, `class`, `style`, `onKeyDown`, …). Content is owned by
 * the player's media props.
 */
export type VideoPlayerProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	keyof VideoPlayerOwn | 'children' | 'onTimeUpdate' | 'onError'
> &
	VideoPlayerOwn

type CenterCue = {
	kind: 'play' | 'pause' | 'back' | 'fwd'
	key: number
}

const clamp = (value: number, lo: number, hi: number) =>
	value < lo ? lo : value > hi ? hi : value

const clamp01 = (value: number) =>
	Number.isFinite(value) ? clamp(value, 0, 1) : 0

/**
 * A hairline-to-filmstrip optical video player. At rest, a 3px hairline rail
 * segmented by chapter micro-gaps; hovering or scrubbing springs it open into
 * a 38px live filmstrip of extracted frames with a magnified preview loupe.
 * Jumps over 2.5s leave an amber return-to-spot bookmark (`B` to jump back),
 * and buffering breathes through an 8×8 Bayer optical veil that sleeps at 0%
 * CPU when idle.
 */
export function VideoPlayer(props: VideoPlayerProps) {
	const rest = omit(
		props,
		'src',
		'poster',
		'loading',
		'chapters',
		'captions',
		'captionSrc',
		'thumbnails',
		'filmstripFrames',
		'aspectRatio',
		'muted',
		'autoPlay',
		'loop',
		'defaultCaptions',
		'label',
		'labels',
		'controller',
		'sound',
		'onPlayChange',
		'onTimeChange',
		'onRetry',
		'styles',
		'class',
		'style',
		'ref',
		'onKeyDown',
		'onPointerMove',
		'onPointerLeave',
		'onClick',
		'onFocusIn',
	)

	let rootEl: HTMLDivElement | null = null
	let videoEl: HTMLVideoElement | null = null
	let railHitEl: HTMLDivElement | null = null
	let handle: VideoPlayerMotionHandle | null = null
	let motionMod: VideoPlayerMotionModule | null = null
	let lastHoverClientX: number | null = null
	let pendingSeekRatio: number | null = null
	let pendingSeekTime: number | null = null
	let pendingSeekBookmark = true

	const eager = createMemo(
		() => props.loading === 'eager' || Boolean(props.autoPlay),
	)
	const [viewportActivated, setViewportActivated] = createSignal(false)
	const isActive = createMemo(() => eager() || viewportActivated())

	const [playing, setPlaying] = createSignal(false)
	const [ended, setEnded] = createSignal(false)
	const [buffering, setBuffering] = createSignal(false)
	const [mediaError, setMediaError] = createSignal(false)
	const [posterDismissed, setPosterDismissed] = createSignal(false)
	const [ready, setReady] = createSignal(false)
	const [duration, setDuration] = createSignal(0)
	const [currentTime, setCurrentTime] = createSignal(0)
	const [muted, setMuted] = createSignal(() =>
		Boolean(props.muted || props.autoPlay),
	)
	const [volume, setVolume] = createSignal<number>(() =>
		props.muted || props.autoPlay ? 0 : 0.85,
	)
	const [speedIdx, setSpeedIdx] = createSignal(1)
	const [captionsOn, setCaptionsOn] = createSignal(() =>
		Boolean(props.defaultCaptions),
	)
	const [vttCaptions, setVttCaptions] = createSignal<VideoCaption[]>([])
	const [fullscreen, setFullscreen] = createSignal(false)
	const [pipSupported, setPipSupported] = createSignal(false)
	const [hudHidden, setHudHidden] = createSignal(false)
	const [controlsFocused, setControlsFocused] = createSignal(false)
	const [railActive, setRailActive] = createSignal(false)
	const [scrubTime, setScrubTime] = createSignal<number | null>(null)
	const [returnBookmark, setReturnBookmark] = createSignal<number | null>(null)
	const [centerCue, setCenterCue] = createSignal<CenterCue | null>(null)
	const [liveStatus, setLiveStatus] = createSignal('')
	const [reducedMotion, setReducedMotion] = createSignal(false)

	let scrubbing = false
	let railHover = false
	let controlsHover = false
	// What handlers and timers ask. The signal is for rendering: in the handler
	// that writes it, it still gives the old answer.
	let controlsFocus = false
	let hudTimer = 0
	let cueTimer = 0
	let tapHistory: {
		time: number
		side: 'left' | 'right'
		wasPlaying: boolean
	} | null = null
	let durationCache = 0
	let currentTimeCache = 0
	let playingCache = false
	let currentSrc = ''
	let currentSpeedRate: number = VIDEO_PLAYER_SPEEDS[1]
	let currentMuted = false
	let currentVolume = 0.85
	let prevSeekStart: number | null = null

	const labels = createMemo<VideoPlayerLabels>(() => {
		const custom = props.labels
		if (!custom) return DEFAULT_VIDEO_PLAYER_LABELS
		const merged: VideoPlayerLabels = { ...DEFAULT_VIDEO_PLAYER_LABELS }
		for (const key of Object.keys(custom) as (keyof VideoPlayerLabels)[]) {
			const val = custom[key]
			if (val !== undefined) {
				;(merged as Record<string, unknown>)[key] = val
			}
		}
		return merged
	})

	const hudVisible = createMemo(
		() => !playing() || !hudHidden() || controlsFocused(),
	)
	const sortedChapters = createMemo(() =>
		[...(props.chapters ?? [])].sort((a, b) => a.time - b.time),
	)
	const allCaptions = createMemo(() =>
		props.captions?.length ? props.captions : vttCaptions(),
	)
	const hasCaptions = createMemo(() => allCaptions().length > 0)

	const chapterAt = (t: number): VideoChapter | null => {
		const list = sortedChapters()
		if (list.length === 0) return null
		let active: VideoChapter | null = null
		for (const ch of list) {
			if (t >= ch.time - 0.15) active = ch
			else break
		}
		return active ?? list[0]!
	}

	const activeChapter = createMemo(() => chapterAt(currentTime()))
	const loupeChapter = createMemo(() => {
		const scrub = scrubTime()
		return scrub !== null ? chapterAt(scrub) : activeChapter()
	})
	const activeCaption = createMemo(() => {
		if (!captionsOn() || !hasCaptions()) return null
		const t = currentTime()
		return allCaptions().find((c) => t >= c.start && t <= c.end)?.text ?? null
	})
	const bookmarkPct = createMemo(() => {
		const bm = returnBookmark()
		const dur = duration()
		return bm !== null && dur > 0 ? clamp01(bm / dur) * 100 : null
	})

	const activate = () => {
		setViewportActivated(true)
	}

	const ensureMediaSrc = () => {
		const v = videoEl
		if (v && currentSrc && !v.getAttribute('src')) {
			// Assign `src` synchronously inside a user gesture so browsers allow unmuted play.
			v.src = currentSrc
		}
		activate()
	}

	const playSound = (name: VideoUiSound, vol: number) => {
		if (props.sound) motionMod?.playVideoUiSound(name, vol)
	}

	const syncProgress = (t: number, dur: number) => {
		currentTimeCache = t
		durationCache = dur
		handle?.syncProgress(t, dur)
	}

	const seekTo = (targetTime: number, recordBookmark = true) => {
		const v = videoEl
		const dur = v?.duration || durationCache
		if (!v || !Number.isFinite(dur) || dur <= 0) return
		const clamped = clamp(targetTime, 0, dur)
		if (recordBookmark && Math.abs(clamped - v.currentTime) >= 2.5) {
			setReturnBookmark(v.currentTime)
		}
		v.currentTime = clamped
		setCurrentTime(clamped)
		syncProgress(clamped, dur)
		if (clamped > 0.05) setPosterDismissed(true)
		if (ended() && clamped < dur - 0.1) setEnded(false)
	}

	const playMedia = (): Promise<void> => {
		const v = videoEl
		if (!v) return Promise.resolve()
		ensureMediaSrc()
		if (v.ended) v.currentTime = 0
		bumpHud()
		return v.play().catch(() => {})
	}

	const pauseMedia = () => {
		const v = videoEl
		if (!v) return
		v.pause()
		bumpHud()
	}

	const seekImperative = (
		targetTime: number,
		options?: VideoPlayerSeekOptions,
	) => {
		const v = videoEl
		if (!v || !Number.isFinite(targetTime)) return
		const recordBookmark = options?.bookmark ?? true
		const shouldPlay = options?.play ?? false
		ensureMediaSrc()
		const dur = v.duration || durationCache
		if (Number.isFinite(dur) && dur > 0) {
			pendingSeekTime = null
			pendingSeekRatio = null
			seekTo(targetTime, recordBookmark)
		} else {
			pendingSeekRatio = null
			pendingSeekTime = Math.max(0, targetTime)
			pendingSeekBookmark = recordBookmark
		}
		if (shouldPlay) {
			void v.play().catch(() => {})
		}
		bumpHud()
	}

	/** Synchronizes reactive UI state and media settings from a live `<video>` element. */
	const syncFromVideo = (v: HTMLVideoElement) => {
		v.playbackRate = VIDEO_PLAYER_SPEEDS[speedIdx()]!
		v.muted = muted()
		v.volume = clamp01(volume())

		if (v.error) {
			setBuffering(false)
			setPlaying(false)
			playingCache = false
			setMediaError(true)
			return
		}
		const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 0
		if (dur > 0) {
			setMediaError(false)
			setDuration(dur)
			setReady(true)
			if (pendingSeekTime !== null) {
				const target = pendingSeekTime
				const bookmark = pendingSeekBookmark
				pendingSeekTime = null
				pendingSeekRatio = null
				seekTo(target, bookmark)
			} else if (pendingSeekRatio !== null) {
				const target = pendingSeekRatio * dur
				pendingSeekRatio = null
				seekTo(target, false)
			} else {
				setCurrentTime(v.currentTime)
				syncProgress(v.currentTime, dur)
				if (!v.paused || v.currentTime > 0.05) setPosterDismissed(true)
			}
			handle?.paintFilmstrip()
		}
		const isNowPlaying = !v.paused && !v.ended
		playingCache = isNowPlaying
		setEnded(v.ended)
		setPlaying(isNowPlaying)
	}

	// Reactively attach the viewport activation observer whenever inactive
	// (handles dynamic `loading="eager"` -> `"lazy"` transitions cleanly).
	createEffect(
		() => isActive(),
		(active) => {
			if (active) {
				// Latch activation so dynamically switching eager -> lazy never drops src.
				setViewportActivated(true)
				return
			}
			const target = rootEl
			if (!target) return
			if (typeof IntersectionObserver === 'undefined') {
				activate()
				return
			}
			const observer = new IntersectionObserver(
				(entries) => {
					if (entries.some((entry) => entry.isIntersecting)) {
						activate()
						observer.disconnect()
					}
				},
				{ rootMargin: '200px 0px' },
			)
			observer.observe(target)
			return () => observer.disconnect()
		},
	)

	// Lazily load and attach the canvas/spring/filmstrip engine only once active
	// (client-side apply phase only: never runs during SSR or hydration compute).
	createEffect(
		() => isActive(),
		(active) => {
			if (!active || !rootEl) return
			let cancelled = false
			let attached: VideoPlayerMotionHandle | null = null
			const target = rootEl

			void import('../motion/fluid/video-player').then((mod) => {
				if (cancelled) return
				motionMod = mod
				attached = mod.attachVideoPlayer(target, {
					src: props.src,
					thumbnails: props.thumbnails,
					filmstripFrames: props.filmstripFrames ?? 10,
					chapters: sortedChapters(),
				})
				handle = attached
				attached.setBuffering(buffering())
				attached.setPlaying(playing())
				attached.syncProgress(currentTimeCache, durationCache)
				if (railActive()) {
					attached.setRailActive(true)
					if (lastHoverClientX !== null) {
						const t = attached.updateHover(lastHoverClientX)
						if (durationCache > 0 || (videoEl?.duration ?? 0) > 0)
							setScrubTime(t)
					}
				}
			})

			return () => {
				cancelled = true
				attached?.destroy()
				if (handle === attached) handle = null
			}
		},
	)

	// Keep a plain mirror of `props.src` for synchronous gesture activation.
	createEffect(
		() => props.src,
		(src) => {
			currentSrc = src
		},
	)

	// Reset playback state when `src` changes.
	createEffect(
		() => props.src,
		() => {
			playingCache = false
			setPlaying(false)
			setMediaError(false)
			setPosterDismissed(false)
			setBuffering(false)
			setEnded(false)
			setReady(false)
			setDuration(0)
			setCurrentTime(0)
			setReturnBookmark(null)
			pendingSeekRatio = null
			pendingSeekTime = null
			durationCache = 0
			currentTimeCache = 0
			handle?.syncProgress(0, 0)
			if (videoEl) {
				videoEl.playbackRate = currentSpeedRate
				videoEl.muted = currentMuted
				videoEl.volume = currentVolume
			}
		},
		{ defer: true },
	)

	// Sync filmstrip source & chapters into the motion controller once attached.
	createEffect(
		() =>
			[
				isActive(),
				props.src,
				props.thumbnails,
				props.filmstripFrames ?? 10,
			] as const,
		([active, src, thumbnails, filmstripFrames]) => {
			if (active) handle?.syncSource(src, thumbnails, filmstripFrames)
		},
		{ defer: true },
	)

	createEffect(
		() => sortedChapters(),
		(chapters) => {
			handle?.syncChapters(chapters)
		},
		{ defer: true },
	)

	createEffect(
		() => railActive(),
		(active) => {
			handle?.setRailActive(active)
		},
	)

	createEffect(
		() => buffering(),
		(active) => {
			handle?.setBuffering(active)
		},
	)

	createEffect(
		() => playing(),
		(isPlaying) => {
			handle?.setPlaying(isPlaying)
			window.clearTimeout(hudTimer)
			if (!isPlaying) return
			hudTimer = window.setTimeout(() => {
				if (!controlsHover && !scrubbing && !controlsFocus) setHudHidden(true)
			}, 2400)
			return () => window.clearTimeout(hudTimer)
		},
	)

	// Optional WebVTT fetch for `captionSrc` — deferred until active, aborted on change/cleanup.
	createEffect(
		() =>
			[isActive(), props.captionSrc, Boolean(props.captions?.length)] as const,
		([active, captionSrc, hasInline]) => {
			if (!captionSrc || hasInline) {
				setVttCaptions([])
				return
			}
			setVttCaptions([])
			if (!active) return
			const controller = new AbortController()
			fetch(captionSrc, { signal: controller.signal })
				.then((r) => (r.ok ? r.text() : ''))
				.then((txt) => {
					if (!controller.signal.aborted)
						setVttCaptions(txt ? parseVttCaptions(txt) : [])
				})
				.catch(() => {
					if (!controller.signal.aborted) setVttCaptions([])
				})
			return () => {
				controller.abort()
			}
		},
	)

	// Sync playback rate, volume & mute to the `<video>` element.
	createEffect(
		() => VIDEO_PLAYER_SPEEDS[speedIdx()]!,
		(rate) => {
			currentSpeedRate = rate
			if (videoEl) videoEl.playbackRate = rate
		},
	)

	createEffect(
		() => [muted(), volume()] as const,
		([isMuted, vol]) => {
			currentMuted = isMuted
			currentVolume = clamp01(vol)
			if (!videoEl) return
			videoEl.muted = isMuted
			videoEl.volume = currentVolume
		},
	)

	// Client-only capabilities, pre-hydration media state sync, fullscreen & reduced motion.
	onSettled(() => {
		if (typeof document !== 'undefined') {
			setPipSupported(Boolean(document.pictureInPictureEnabled))
		}
		if (videoEl) syncFromVideo(videoEl)

		const onFullscreenChange = () =>
			setFullscreen(document.fullscreenElement === rootEl)
		document.addEventListener('fullscreenchange', onFullscreenChange)

		const media =
			typeof window !== 'undefined' && typeof window.matchMedia === 'function'
				? window.matchMedia('(prefers-reduced-motion: reduce)')
				: null
		const syncReduced = () => setReducedMotion(media?.matches ?? false)
		syncReduced()
		media?.addEventListener('change', syncReduced)

		return () => {
			document.removeEventListener('fullscreenchange', onFullscreenChange)
			media?.removeEventListener('change', syncReduced)
			window.clearTimeout(hudTimer)
			window.clearTimeout(cueTimer)
		}
	})

	const bumpHud = (keepOpen = false) => {
		setHudHidden(false)
		window.clearTimeout(hudTimer)
		if (keepOpen || !playing() || controlsHover || scrubbing || controlsFocus)
			return
		hudTimer = window.setTimeout(() => {
			if (!controlsHover && !scrubbing && !controlsFocus) setHudHidden(true)
		}, 2400)
	}

	const flashCenterCue = (kind: CenterCue['kind']) => {
		setCenterCue({ kind, key: Date.now() })
		window.clearTimeout(cueTimer)
		cueTimer = window.setTimeout(() => setCenterCue(null), 540)
	}

	const toggleMute = () => {
		if (muted() || volume() === 0) {
			setMuted(false)
			if (volume() === 0) setVolume(0.75)
		} else {
			setMuted(true)
		}
	}

	const togglePlay = (showCue = false) => {
		const v = videoEl
		if (!v) return
		ensureMediaSrc()
		if (v.paused || v.ended) {
			if (v.ended) v.currentTime = 0
			void v.play().catch(() => {})
			if (showCue) flashCenterCue('play')
		} else {
			v.pause()
			if (showCue) flashCenterCue('pause')
		}
		bumpHud()
	}

	const jumpBackToBookmark = () => {
		const target = returnBookmark()
		if (target === null) return
		setReturnBookmark(null)
		seekTo(target, false)
		playSound('pop', 0.32)
		setLiveStatus(labels().returnedToBookmark(formatVideoClock(target)))
	}

	const cycleSpeed = () => {
		const next = (speedIdx() + 1) % VIDEO_PLAYER_SPEEDS.length
		setSpeedIdx(next)
		playSound('tick', 0.3)
		setLiveStatus(labels().playbackSpeed(VIDEO_PLAYER_SPEEDS[next]!))
	}

	// Bind optional external imperative controller (`createVideoPlayerController()`).
	const controllerTarget: VideoPlayerControllerTarget = {
		play: playMedia,
		pause: pauseMedia,
		togglePlay: () => togglePlay(false),
		seekTo: seekImperative,
		returnToBookmark: jumpBackToBookmark,
		getCurrentTime: () => videoEl?.currentTime ?? currentTimeCache,
		getDuration: () =>
			videoEl && Number.isFinite(videoEl.duration) && videoEl.duration > 0
				? videoEl.duration
				: durationCache,
		getIsPlaying: () =>
			videoEl ? !videoEl.paused && !videoEl.ended : playingCache,
	}

	createEffect(
		() => props.controller,
		(ctrl) => {
			if (!ctrl) return
			controllerTargets.set(ctrl, controllerTarget)
			return () => {
				if (controllerTargets.get(ctrl) === controllerTarget) {
					controllerTargets.delete(ctrl)
				}
			}
		},
	)

	const toggleFullscreen = () => {
		if (!rootEl) return
		if (document.fullscreenElement === rootEl) {
			void document.exitFullscreen?.().catch(() => {})
		} else {
			void rootEl.requestFullscreen?.().catch(() => {})
		}
	}

	const togglePiP = () => {
		if (!videoEl || !document.pictureInPictureEnabled) return
		if (document.pictureInPictureElement === videoEl) {
			void document.exitPictureInPicture?.().catch(() => {})
		} else {
			void videoEl.requestPictureInPicture?.().catch(() => {})
		}
	}

	/** Computes normalized rail ratio [0, 1] directly from DOM geometry (independent of lazy motion chunk). */
	const ratioFromClientX = (clientX: number): number | null => {
		if (!railHitEl) return null
		const rect = railHitEl.getBoundingClientRect()
		if (rect.width <= 0) return null
		return clamp01((clientX - rect.left) / rect.width)
	}

	const updateHover = (
		clientX: number,
	): { ratio: number | null; time: number | null } => {
		lastHoverClientX = clientX
		const ratio = ratioFromClientX(clientX)
		handle?.updateHover(clientX)
		const dur = durationCache || videoEl?.duration || 0
		if (ratio !== null && Number.isFinite(dur) && dur > 0) {
			const t = ratio * dur
			setScrubTime(t)
			return { ratio, time: t }
		}
		return { ratio, time: null }
	}

	const seekFromPointer = (clientX: number) => {
		const { ratio, time } = updateHover(clientX)
		if (time !== null) {
			pendingSeekRatio = null
			pendingSeekTime = null
			seekTo(time, false)
		} else if (ratio !== null) {
			pendingSeekTime = null
			pendingSeekRatio = ratio
		}
	}

	const handleRailPointerMove = (e: PointerEvent) => {
		activate()
		railHover = true
		setRailActive(true)
		if (scrubbing) seekFromPointer(e.clientX)
		else updateHover(e.clientX)
	}

	const handleRailPointerDown = (
		e: PointerEvent & { currentTarget: HTMLDivElement },
	) => {
		if (e.button !== 0) return
		activate()
		e.currentTarget.setPointerCapture(e.pointerId)
		scrubbing = true
		prevSeekStart = videoEl?.currentTime ?? currentTimeCache
		setRailActive(true)
		seekFromPointer(e.clientX)
		playSound('tick', 0.28)
	}

	const handleRailPointerUp = (
		e: PointerEvent & { currentTarget: HTMLDivElement },
	) => {
		if (!scrubbing) return
		scrubbing = false
		if (e.currentTarget.hasPointerCapture(e.pointerId)) {
			e.currentTarget.releasePointerCapture(e.pointerId)
		}
		const startT = prevSeekStart
		const endT = videoEl?.currentTime ?? currentTimeCache
		if (startT !== null && Math.abs(endT - startT) >= 2.5) {
			setReturnBookmark(startT)
		}
		prevSeekStart = null
		if (!railHover) {
			setRailActive(false)
			setScrubTime(null)
			lastHoverClientX = null
			handle?.hideNeedle()
		}
		bumpHud()
	}

	const handleRailPointerLeave = () => {
		railHover = false
		if (!scrubbing) {
			setRailActive(false)
			setScrubTime(null)
			lastHoverClientX = null
			handle?.hideNeedle()
		}
	}

	const handleStageClick = (
		e: MouseEvent & { currentTarget: HTMLDivElement },
	) => {
		if (e.defaultPrevented) return
		// Ignore clicks originating from interactive HUD controls; transparent
		// gradient padding remains click-through so narrow players can toggle play.
		if (
			(e.target as HTMLElement).closest(
				'button, input, a, [data-slot="video-player-rail"], [data-slot="video-player-error"]',
			)
		)
			return
		const now = Date.now()
		const rect = e.currentTarget.getBoundingClientRect()
		const relX = (e.clientX - rect.left) / Math.max(1, rect.width)
		const side: 'left' | 'right' | null =
			relX < 0.28 ? 'left' : relX > 0.72 ? 'right' : null

		if (
			side &&
			tapHistory &&
			tapHistory.side === side &&
			now - tapHistory.time < 320
		) {
			const prevPlaying = tapHistory.wasPlaying
			tapHistory = null
			const delta = side === 'left' ? -10 : 10
			seekTo(currentTimeCache + delta, true)
			// Restore playback state from before the first tap so double-tap seek
			// never leaves the video accidentally paused/playing.
			if (videoEl) {
				if (prevPlaying && videoEl.paused) void videoEl.play().catch(() => {})
				else if (!prevPlaying && !videoEl.paused) videoEl.pause()
			}
			flashCenterCue(side === 'left' ? 'back' : 'fwd')
			playSound('tick', 0.3)
			return
		}
		const wasPlaying = videoEl ? !videoEl.paused && !videoEl.ended : playing()
		if (side) tapHistory = { time: now, side, wasPlaying }
		togglePlay(true)
	}

	const handleKeyDown = (e: KeyboardEvent) => {
		if (e.defaultPrevented) return
		const target = e.target as HTMLElement
		const tag = target.tagName
		if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

		// Preserve native Space / Enter activation on buttons and links inside the player.
		const onButtonOrLink = Boolean(target.closest('button, a'))
		const onSlider = target === railHitEl
		const key = e.key.toLowerCase()

		if (onButtonOrLink && (key === ' ' || e.key === 'Enter')) return

		// APG Slider keyboard contract when focus is on the seek timeline slider.
		if (onSlider) {
			if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
				e.preventDefault()
				seekTo(currentTimeCache - 5, true)
				flashCenterCue('back')
				bumpHud()
				return
			}
			if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
				e.preventDefault()
				seekTo(currentTimeCache + 5, true)
				flashCenterCue('fwd')
				bumpHud()
				return
			}
			if (e.key === 'PageDown') {
				e.preventDefault()
				seekTo(currentTimeCache - 10, true)
				flashCenterCue('back')
				bumpHud()
				return
			}
			if (e.key === 'PageUp') {
				e.preventDefault()
				seekTo(currentTimeCache + 10, true)
				flashCenterCue('fwd')
				bumpHud()
				return
			}
		}

		if (key === ' ' || key === 'k') {
			e.preventDefault()
			togglePlay(true)
		} else if (key === 'j') {
			e.preventDefault()
			seekTo(currentTimeCache - 10, true)
			flashCenterCue('back')
		} else if (key === 'l') {
			e.preventDefault()
			seekTo(currentTimeCache + 10, true)
			flashCenterCue('fwd')
		} else if (e.key === 'ArrowLeft') {
			e.preventDefault()
			seekTo(currentTimeCache - 5, true)
			flashCenterCue('back')
		} else if (e.key === 'ArrowRight') {
			e.preventDefault()
			seekTo(currentTimeCache + 5, true)
			flashCenterCue('fwd')
		} else if (e.key === 'ArrowUp') {
			e.preventDefault()
			setMuted(false)
			setVolume((v) => clamp01(v + 0.1))
			bumpHud()
		} else if (e.key === 'ArrowDown') {
			e.preventDefault()
			const next = clamp01(volume() - 0.1)
			setVolume(next)
			if (next === 0) setMuted(true)
			bumpHud()
		} else if (key === 'm') {
			e.preventDefault()
			toggleMute()
			bumpHud()
		} else if (key === 'c' && hasCaptions()) {
			e.preventDefault()
			setCaptionsOn((c) => !c)
			bumpHud()
		} else if (key === 'f') {
			e.preventDefault()
			toggleFullscreen()
		} else if (key === 'b' && returnBookmark() !== null) {
			e.preventDefault()
			jumpBackToBookmark()
		} else if (e.key >= '0' && e.key <= '9' && durationCache > 0) {
			e.preventDefault()
			seekTo((Number(e.key) / 10) * durationCache, true)
			bumpHud()
		} else if (e.key === 'Home') {
			e.preventDefault()
			seekTo(0, true)
			bumpHud()
		} else if (e.key === 'End' && durationCache > 0) {
			e.preventDefault()
			seekTo(durationCache, true)
			bumpHud()
		} else if (e.key === '>') {
			e.preventDefault()
			setSpeedIdx((i) => Math.min(VIDEO_PLAYER_SPEEDS.length - 1, i + 1))
			bumpHud()
		} else if (e.key === '<') {
			e.preventDefault()
			setSpeedIdx((i) => Math.max(0, i - 1))
			bumpHud()
		}
	}

	const look = createMemo(() =>
		videoPlayerStyle({
			aspectRatio: props.aspectRatio ?? '16 / 10',
			captionsOn: captionsOn(),
		}),
	)
	const rootAttrs = () => look().root(props.styles)
	const label = () => props.label ?? labels().region
	const currentSpeed = () => VIDEO_PLAYER_SPEEDS[speedIdx()]!

	return (
		<div
			role="region"
			aria-label={label()}
			tabindex={0}
			{...rest}
			ref={[
				props.ref,
				(el: HTMLDivElement) => {
					rootEl = el
				},
			]}
			data-slot="video-player"
			data-activated={isActive() ? 'true' : 'false'}
			data-hud-visible={hudVisible() ? 'true' : 'false'}
			data-filmstrip-open={railActive() ? 'true' : 'false'}
			onFocusIn={chain(props.onFocusIn, () => {
				activate()
				bumpHud()
			})}
			onKeyDown={chain(props.onKeyDown, handleKeyDown)}
			onPointerMove={chain(props.onPointerMove, () => bumpHud())}
			onPointerLeave={chain(props.onPointerLeave, () => {
				if (playing() && !scrubbing && !controlsFocus) setHudHidden(true)
			})}
			onClick={chain(props.onClick, handleStageClick)}
			class={[rootAttrs().class, props.class]}
			style={mergeStyle(rootAttrs().style, props.style)}
		>
			{/* Native HTML5 video surface (no src / preload="none" until viewport or interaction when lazy) */}
			<video
				ref={(el) => {
					videoEl = el
				}}
				data-slot="video-player-video"
				src={isActive() ? props.src : undefined}
				muted={muted()}
				autoplay={props.autoPlay}
				loop={props.loop}
				playsinline
				preload={isActive() ? 'metadata' : 'none'}
				onLoadedMetadata={(e) => {
					syncFromVideo(e.currentTarget)
				}}
				onDurationChange={(e) => {
					syncFromVideo(e.currentTarget)
				}}
				onCanPlay={() => {
					setMediaError(false)
					setReady(true)
					setBuffering(false)
				}}
				onError={() => {
					playingCache = false
					setBuffering(false)
					setPlaying(false)
					setMediaError(true)
				}}
				onWaiting={() => setBuffering(true)}
				onPlaying={() => {
					playingCache = true
					setBuffering(false)
					setPosterDismissed(true)
					setPlaying(true)
					setEnded(false)
					props.onPlayChange?.(true)
				}}
				onPause={() => {
					playingCache = false
					setPlaying(false)
					props.onPlayChange?.(false)
				}}
				onEnded={() => {
					playingCache = false
					setPlaying(false)
					setEnded(true)
					props.onPlayChange?.(false)
				}}
				onTimeUpdate={(e) => {
					const v = e.currentTarget
					const dur = v.duration || durationCache
					setCurrentTime(v.currentTime)
					syncProgress(v.currentTime, dur)
					props.onTimeChange?.(v.currentTime, dur)
				}}
				{...look().video()}
			>
				<Show when={isActive() && props.captionSrc}>
					{(captionSrc) => (
						<track
							kind="captions"
							src={captionSrc()}
							label={labels().captions}
						/>
					)}
				</Show>
			</video>

			{/* Poster image: native loading="lazy" prevents off-screen eager downloads while keeping SSR LCP */}
			<Show when={props.poster && !posterDismissed() && !mediaError()}>
				<img
					data-slot="video-player-poster"
					src={props.poster}
					alt=""
					aria-hidden="true"
					loading={eager() ? 'eager' : 'lazy'}
					decoding="async"
					{...look().poster()}
				/>
			</Show>

			{/* Optical 8×8 Bayer buffering veil (0% CPU when not buffering) */}
			<canvas
				data-slot="video-player-buffer"
				data-buffering={buffering() ? 'true' : 'false'}
				aria-hidden="true"
				{...look().bufferCanvas()}
			/>

			{/* Media load error state with retry */}
			<Show when={mediaError()}>
				<div
					role="alert"
					data-slot="video-player-error"
					onClick={(e) => e.stopPropagation()}
					{...look().errorOverlay()}
				>
					<p {...look().errorText()}>{labels().loadError}</p>
					<button
						type="button"
						onClick={(e) => {
							e.stopPropagation()
							setMediaError(false)
							if (props.onRetry) props.onRetry()
							else videoEl?.load()
						}}
						{...look().retryButton()}
					>
						{labels().retry}
					</button>
				</div>
			</Show>

			{/* Initial resting Play pill (yields cleanly when scrub loupe opens) */}
			<Show
				when={!mediaError() && !playing() && (currentTime() < 0.05 || ended())}
			>
				<div data-slot="video-player-play-overlay" {...look().playOverlay()}>
					<span aria-hidden="true" {...look().playPill()}>
						<Show
							when={ended()}
							fallback={
								<IconPlay aria-hidden="true" {...look().playPillIcon()} />
							}
						>
							<IconRotateCcw aria-hidden="true" {...look().replayPillIcon()} />
						</Show>
					</span>
				</div>
			</Show>

			{/* Brief center optical feedback cue on click / J / L skip */}
			<Show when={!reducedMotion() && centerCue()}>
				{(cue) => (
					<div
						data-slot="video-player-cue"
						aria-hidden="true"
						{...look().cueOverlay()}
					>
						<span {...look().cuePill()}>
							<Show
								when={cue().kind === 'play'}
								fallback={
									<Show
										when={cue().kind === 'pause'}
										fallback={cue().kind === 'back' ? '-10s' : '+10s'}
									>
										<IconPause aria-hidden="true" {...look().cueIcon()} />
									</Show>
								}
							>
								<IconPlay aria-hidden="true" {...look().cuePlayIcon()} />
							</Show>
						</span>
					</div>
				)}
			</Show>

			{/* Live captions pill (fades cleanly while the magnified scrub loupe is active) */}
			<Show when={activeCaption()}>
				{(captionText) => (
					<div data-slot="video-player-caption" {...look().captionWrap()}>
						<p {...look().captionPill()}>{captionText()}</p>
					</div>
				)}
			</Show>

			{/* Ultra-minimal 2px bottom progress whisper when HUD hides during playback */}
			<div
				data-slot="video-player-whisper"
				aria-hidden="true"
				{...look().whisperTrack()}
			>
				<div data-slot="video-player-whisper-fill" {...look().whisperFill()} />
			</div>

			{/* Hairline optical HUD */}
			<div
				data-slot="video-player-controls"
				onFocusIn={() => {
					controlsFocus = true
					setControlsFocused(true)
					bumpHud(true)
				}}
				onFocusOut={(e) => {
					const next = e.relatedTarget as Node | null
					if (!next || !e.currentTarget.contains(next)) {
						controlsFocus = false
						setControlsFocused(false)
						bumpHud()
					}
				}}
				onPointerEnter={() => {
					controlsHover = true
					activate()
					handle?.ensureFilmstrip()
					bumpHud(true)
				}}
				onPointerLeave={() => {
					controlsHover = false
					bumpHud()
				}}
				{...look().controls()}
			>
				{/* Signature Hairline-to-Filmstrip Scrubber */}
				<div
					ref={(el) => {
						railHitEl = el
					}}
					data-slot="video-player-rail"
					role="slider"
					tabindex={0}
					aria-label={labels().seekTimeline}
					aria-valuemin={0}
					aria-valuemax={Math.round(duration())}
					aria-valuenow={Math.round(currentTime())}
					aria-valuetext={labels().seekValueText(
						formatVideoClock(currentTime()),
						formatVideoClock(duration()),
						activeChapter()?.title,
					)}
					data-filmstrip-open={railActive() ? 'true' : 'false'}
					onFocus={() => {
						activate()
						handle?.ensureFilmstrip()
					}}
					onPointerMove={handleRailPointerMove}
					onPointerDown={handleRailPointerDown}
					onPointerUp={handleRailPointerUp}
					onPointerCancel={handleRailPointerUp}
					onPointerLeave={handleRailPointerLeave}
					{...look().railHit()}
				>
					{/* Floating Magnified Scrub Loupe (real frame + chapter title + timestamp) */}
					<div
						data-slot="video-player-loupe"
						aria-hidden="true"
						{...look().loupe()}
					>
						<canvas
							data-slot="video-player-loupe-canvas"
							{...look().loupeCanvas()}
						/>
						<div {...look().loupeMeta()}>
							<span {...look().loupeTitle()}>
								{loupeChapter()?.title ?? labels().preview}
							</span>
							<span {...look().loupeTime()}>
								{formatVideoClock(scrubTime() ?? currentTime())}
							</span>
						</div>
					</div>

					{/* Hairline rail -> springs vertically into 38px optical filmstrip */}
					<div data-slot="video-player-rail-box" {...look().railBox()}>
						<canvas
							data-slot="video-player-filmstrip"
							aria-hidden="true"
							{...look().filmstripCanvas()}
						/>

						<div data-slot="video-player-played" {...look().playedBar()} />

						<Show when={duration() > 0 && sortedChapters().length > 1}>
							<For each={sortedChapters().slice(1)}>
								{(chapter) => (
									<span
										aria-hidden="true"
										{...look().chapterGap(
											clamp01(chapter.time / duration()) * 100,
										)}
									/>
								)}
							</For>
						</Show>

						<Show when={bookmarkPct() !== null}>
							<span
								aria-hidden="true"
								{...look().bookmarkNotch(bookmarkPct()!)}
							/>
						</Show>

						<div
							data-slot="video-player-needle"
							aria-hidden="true"
							{...look().needle()}
						/>
					</div>
				</div>

				{/* Hairline Control Row */}
				<div {...look().controlRow()}>
					{/* Left: Play/Pause, Volume, Clock, Chapter, Return Bookmark */}
					<div {...look().controlGroupLeft()}>
						<button
							type="button"
							aria-label={
								playing()
									? labels().pause
									: ended()
										? labels().replay
										: labels().play
							}
							onClick={() => togglePlay(false)}
							{...look().iconButton()}
						>
							<span aria-hidden="true" {...look().iconLayer(!playing())}>
								<Show
									when={ended()}
									fallback={
										<IconPlay
											aria-hidden="true"
											{...look().controlPlayIcon()}
										/>
									}
								>
									<IconRotateCcw aria-hidden="true" {...look().controlIcon()} />
								</Show>
							</span>
							<span aria-hidden="true" {...look().iconLayer(playing())}>
								<IconPause aria-hidden="true" {...look().controlPauseIcon()} />
							</span>
						</button>

						{/* Mute + hover-expanding hairline volume track */}
						<div data-slot="video-player-volume" {...look().volumeGroup()}>
							<button
								type="button"
								aria-label={
									muted() || volume() === 0 ? labels().unmute : labels().mute
								}
								onClick={toggleMute}
								{...look().iconButton()}
							>
								<Show
									when={muted() || volume() === 0}
									fallback={
										<IconVolume2 aria-hidden="true" {...look().controlIcon()} />
									}
								>
									<IconVolumeX aria-hidden="true" {...look().controlIcon()} />
								</Show>
							</button>
							<div {...look().volumeTrack()}>
								<input
									type="range"
									aria-label={labels().volume}
									min={0}
									max={1}
									step={0.05}
									value={muted() ? 0 : volume()}
									onInput={(e) => {
										const next = Number(e.currentTarget.value)
										setVolume(next)
										setMuted(next === 0)
									}}
									{...look().volumeRange()}
								/>
							</div>
						</div>

						{/* Tabular clock */}
						<span {...look().clock()}>
							{formatVideoClock(currentTime())}
							<span {...look().clockDivider()}>/</span>
							<span {...look().clockDuration()}>
								{ready() ? formatVideoClock(duration()) : '0:00'}
							</span>
						</span>

						{/* Current chapter name */}
						<Show when={activeChapter()}>
							{(chapter) => (
								<span {...look().chapterTitle()}>{chapter().title}</span>
							)}
						</Show>

						{/* One-tap Return-to-previous-spot pill */}
						<Show when={returnBookmark() !== null}>
							<button
								type="button"
								data-slot="video-player-bookmark"
								aria-label={labels().returnToBookmark(
									formatVideoClock(returnBookmark()!),
								)}
								onClick={jumpBackToBookmark}
								{...look().bookmarkButton()}
							>
								<IconUndo2 aria-hidden="true" {...look().bookmarkIcon()} />
								{formatVideoClock(returnBookmark()!)}
							</button>
						</Show>
					</div>

					{/* Right: Speed, Captions, PiP, Fullscreen */}
					<div {...look().controlGroupRight()}>
						<button
							type="button"
							aria-label={labels().playbackSpeed(currentSpeed())}
							onClick={cycleSpeed}
							{...look().speedButton()}
						>
							{currentSpeed()}×
						</button>

						<Show when={hasCaptions()}>
							<button
								type="button"
								aria-label={
									captionsOn() ? labels().hideCaptions : labels().showCaptions
								}
								aria-pressed={captionsOn() ? 'true' : 'false'}
								onClick={() => setCaptionsOn((c) => !c)}
								{...look().captionsButton()}
							>
								<IconCaptions aria-hidden="true" {...look().controlIcon()} />
							</button>
						</Show>

						<Show when={pipSupported()}>
							<button
								type="button"
								aria-label={labels().pictureInPicture}
								onClick={togglePiP}
								{...look().pipButton()}
							>
								<IconPictureInPicture2
									aria-hidden="true"
									{...look().controlIcon()}
								/>
							</button>
						</Show>

						<button
							type="button"
							aria-label={
								fullscreen()
									? labels().exitFullscreen
									: labels().enterFullscreen
							}
							onClick={toggleFullscreen}
							{...look().iconButton()}
						>
							<Show
								when={fullscreen()}
								fallback={
									<IconMaximize aria-hidden="true" {...look().controlIcon()} />
								}
							>
								<IconMinimize aria-hidden="true" {...look().controlIcon()} />
							</Show>
						</button>
					</div>
				</div>
			</div>

			<span role="status" aria-live="polite" {...look().screenReader()}>
				{liveStatus()}
			</span>
		</div>
	)
}

export type {
	VideoCaption,
	VideoChapter,
	VideoUiSound,
} from '../motion/fluid/video-player'
