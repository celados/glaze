// Hairline-to-filmstrip optical video player motion, canvas and audio engine.
// Derived from Hairline UI `video-player` (MIT License, Copyright (c) 2026
// Hairline UI; vendor/hairline-ui-LICENSE).
//
// Why JavaScript motion: CSS cannot run an interruptible spring driving
// hairline height + filmstrip opacity + loupe lift together, extract and cache
// real video frames into a canvas strip and preview loupe, paint a live 8×8
// Bayer optical buffering veil that sleeps at 0% CPU when idle, or sync the
// playhead bar at 60fps without reactive churn.

export type VideoChapter = {
	/** Start timestamp in seconds. */
	time: number
	/** Short chapter name shown on the filmstrip loupe and control bar. */
	title: string
}

export type VideoCaption = {
	/** Start timestamp in seconds. */
	start: number
	/** End timestamp in seconds. */
	end: number
	/** Caption text line(s). */
	text: string
}

export type VideoUiSound = 'tick' | 'pop'

export const VIDEO_PLAYER_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const
export const VIDEO_THUMB_WIDTH = 160
export const VIDEO_THUMB_HEIGHT = 100

const clamp = (value: number, lo: number, hi: number) =>
	value < lo ? lo : value > hi ? hi : value

const clamp01 = (value: number) =>
	Number.isFinite(value) ? clamp(value, 0, 1) : 0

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

/* ── Shared damped spring loop (sleeps when the last spring rests) ── */

type SpringConfig = { stiffness: number; damping: number; mass?: number }

type Spring = {
	get(): number
	set(target: number): void
	jump(value: number): void
	stop(): void
}

const SPRING_STEP = 1 / 240
type RunningSpring = { step: () => void }
const runningSprings = new Set<RunningSpring>()
const springPainters = new Set<() => void>()
let springFrame = 0
let springLast = 0
let springSpare = 0

function springTick(now: number) {
	springSpare += Math.min((now - springLast) / 1000, 0.05)
	springLast = now
	while (springSpare >= SPRING_STEP) {
		runningSprings.forEach((spring) => spring.step())
		springSpare -= SPRING_STEP
	}
	const painters = [...springPainters]
	springPainters.clear()
	painters.forEach((paint) => paint())
	springFrame = runningSprings.size ? requestAnimationFrame(springTick) : 0
}

function wakeSprings(spring: RunningSpring) {
	runningSprings.add(spring)
	if (springFrame || typeof requestAnimationFrame === 'undefined') return
	springSpare = 0
	springFrame = requestAnimationFrame((now) => {
		springLast = now - 1000 / 60
		springTick(now)
	})
}

function createSpring(
	initial: number,
	config: SpringConfig,
	onFrame: () => void,
	precision = 0.002,
): Spring {
	let value = initial
	let velocity = 0
	let target = initial
	const { stiffness, damping, mass = 1 } = config
	const running: RunningSpring = {
		step() {
			velocity +=
				((-stiffness * (value - target) - damping * velocity) / mass) *
				SPRING_STEP
			value += velocity * SPRING_STEP
			if (
				Math.abs(value - target) < precision &&
				Math.abs(velocity) < precision * 10
			) {
				value = target
				velocity = 0
				runningSprings.delete(running)
			}
			springPainters.add(onFrame)
		},
	}
	return {
		get: () => value,
		set(next) {
			if (next === target && !runningSprings.has(running)) return
			target = next
			wakeSprings(running)
		},
		jump(next) {
			value = next
			target = next
			velocity = 0
			runningSprings.delete(running)
			onFrame()
		},
		stop() {
			runningSprings.delete(running)
		},
	}
}

/* ── Procedural Web Audio UI sounds (opt-in via `sound`) ── */

let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
	if (typeof window === 'undefined') return null
	if (!audioCtx) {
		const Ctx =
			window.AudioContext ??
			(window as unknown as { webkitAudioContext?: typeof AudioContext })
				.webkitAudioContext
		if (!Ctx) return null
		audioCtx = new Ctx()
	}
	if (audioCtx.state === 'suspended') void audioCtx.resume().catch(() => {})
	return audioCtx
}

function playTone(
	ctx: AudioContext,
	out: AudioNode,
	at: number,
	length: number,
	options: { type?: OscillatorType; from: number; to?: number; level?: number },
) {
	const { type = 'sine', from, to = from, level = 0.3 } = options
	const osc = ctx.createOscillator()
	osc.type = type
	osc.frequency.setValueAtTime(from, at)
	osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + length)
	const gain = ctx.createGain()
	gain.gain.setValueAtTime(0.0001, at)
	gain.gain.exponentialRampToValueAtTime(level, at + 0.006)
	gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
	osc.connect(gain).connect(out)
	osc.start(at)
	osc.stop(at + length + 0.02)
}

/** Plays a short synthesized interface sound (`tick` or `pop`). */
export function playVideoUiSound(name: VideoUiSound, volume = 0.3) {
	const ctx = getAudioContext()
	if (!ctx) return
	const out = ctx.createGain()
	out.gain.value = clamp01(volume) * 0.5
	out.connect(ctx.destination)
	const t = ctx.currentTime + 0.005
	if (name === 'tick') {
		playTone(ctx, out, t, 0.025, {
			type: 'triangle',
			from: 1900,
			to: 1500,
			level: 0.25,
		})
	} else {
		playTone(ctx, out, t, 0.06, {
			type: 'sine',
			from: 620,
			to: 980,
			level: 0.3,
		})
	}
	window.setTimeout(() => out.disconnect(), 300)
}

/* ── 8×8 Bayer matrix & filmstrip helpers ── */

const BAYER8: Float32Array = (() => {
	const matrix = [
		[0, 32, 8, 40, 2, 34, 10, 42],
		[48, 16, 56, 24, 50, 18, 58, 26],
		[12, 44, 4, 36, 14, 46, 6, 38],
		[60, 28, 52, 20, 62, 30, 54, 22],
		[3, 35, 11, 43, 1, 33, 9, 41],
		[51, 19, 59, 27, 49, 17, 57, 25],
		[15, 47, 7, 39, 13, 45, 5, 37],
		[63, 31, 55, 23, 61, 29, 53, 21],
	]
	const out = new Float32Array(64)
	for (let y = 0; y < 8; y++) {
		for (let x = 0; x < 8; x++) {
			out[(y << 3) | x] = (matrix[y]![x]! + 0.5) / 64
		}
	}
	return out
})()

const IS_LE = (() => {
	const buffer = new ArrayBuffer(4)
	new Uint32Array(buffer)[0] = 0x0a0b0c0d
	return new Uint8Array(buffer)[0] === 0x0d
})()

function packRgba(r: number, g: number, b: number, a: number): number {
	const ri = r < 0 ? 0 : r > 255 ? 255 : r | 0
	const gi = g < 0 ? 0 : g > 255 ? 255 : g | 0
	const bi = b < 0 ? 0 : b > 255 ? 255 : b | 0
	const ai = a < 0 ? 0 : a > 255 ? 255 : a | 0
	return IS_LE
		? ((ai << 24) | (bi << 16) | (gi << 8) | ri) >>> 0
		: ((ri << 24) | (gi << 16) | (bi << 8) | ai) >>> 0
}

type FrameSource = HTMLCanvasElement | HTMLImageElement

const MAX_FILMSTRIP_CACHE = 16
const filmstripCache = new Map<string, FrameSource[]>()

function getCachedFilmstrip(key: string): FrameSource[] | undefined {
	const hit = filmstripCache.get(key)
	if (!hit) return undefined
	// Refresh recency for bounded LRU eviction.
	filmstripCache.delete(key)
	filmstripCache.set(key, hit)
	return hit
}

function setCachedFilmstrip(key: string, value: FrameSource[]) {
	filmstripCache.delete(key)
	filmstripCache.set(key, value)
	while (filmstripCache.size > MAX_FILMSTRIP_CACHE) {
		const oldest = filmstripCache.keys().next().value
		if (oldest === undefined) break
		filmstripCache.delete(oldest)
	}
}

function isSameOriginUrl(src: string): boolean {
	if (typeof window === 'undefined') return true
	try {
		return new URL(src, window.location.href).origin === window.location.origin
	} catch {
		return true
	}
}

function drawCover(
	ctx: CanvasRenderingContext2D,
	src: FrameSource,
	dx: number,
	dy: number,
	dw: number,
	dh: number,
) {
	const sw = src instanceof HTMLCanvasElement ? src.width : src.naturalWidth
	const sh = src instanceof HTMLCanvasElement ? src.height : src.naturalHeight
	if (sw <= 0 || sh <= 0) return
	const scale = Math.max(dw / sw, dh / sh)
	const cw = dw / scale
	const ch = dh / scale
	const sx = (sw - cw) * 0.5
	const sy = (sh - ch) * 0.5
	ctx.drawImage(src, sx, sy, cw, ch, dx, dy, dw, dh)
}

export type VideoPlayerMotionOptions = {
	src: string
	thumbnails?: readonly string[]
	filmstripFrames?: number
	chapters?: readonly VideoChapter[]
}

export type VideoPlayerMotionHandle = {
	setRailActive(active: boolean): void
	setBuffering(active: boolean): void
	setPlaying(playing: boolean): void
	syncProgress(currentTime: number, duration: number): void
	updateHover(clientX: number): number
	hideNeedle(): void
	ensureFilmstrip(): void
	syncChapters(chapters: readonly VideoChapter[]): void
	syncSource(
		src: string,
		thumbnails: readonly string[] | undefined,
		filmstripFrames: number,
	): void
	paintFilmstrip(): void
	destroy(): void
}

/**
 * Attaches the optical filmstrip spring, frame extractor, loupe canvas, Bayer
 * buffering veil and 60fps playhead sync to a VideoPlayer root element.
 */
export function attachVideoPlayer(
	root: HTMLElement,
	options: VideoPlayerMotionOptions,
): VideoPlayerMotionHandle {
	const video = root.querySelector<HTMLVideoElement>(
		'[data-slot="video-player-video"]',
	)
	const bufferCanvas = root.querySelector<HTMLCanvasElement>(
		'[data-slot="video-player-buffer"]',
	)
	const railHit = root.querySelector<HTMLElement>(
		'[data-slot="video-player-rail"]',
	)
	const railBox = root.querySelector<HTMLElement>(
		'[data-slot="video-player-rail-box"]',
	)
	const filmstripCanvas = root.querySelector<HTMLCanvasElement>(
		'[data-slot="video-player-filmstrip"]',
	)
	const playedBar = root.querySelector<HTMLElement>(
		'[data-slot="video-player-played"]',
	)
	const whisperFill = root.querySelector<HTMLElement>(
		'[data-slot="video-player-whisper-fill"]',
	)
	const needle = root.querySelector<HTMLElement>(
		'[data-slot="video-player-needle"]',
	)
	const loupeWrap = root.querySelector<HTMLElement>(
		'[data-slot="video-player-loupe"]',
	)
	const loupeCanvas = root.querySelector<HTMLCanvasElement>(
		'[data-slot="video-player-loupe-canvas"]',
	)

	let destroyed = false
	let visible = true
	let docHidden = typeof document !== 'undefined' ? document.hidden : false
	let reduced =
		typeof window !== 'undefined' &&
		typeof window.matchMedia === 'function' &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches

	let railActive = false
	let buffering = false
	let playing = false
	let currentTime = 0
	let duration = 0
	let chapters: VideoChapter[] = [...(options.chapters ?? [])].sort(
		(a, b) => a.time - b.time,
	)
	let frames: FrameSource[] = []
	let extractToken = 0
	let activeProbeCleanup: (() => void) | null = null
	let currentSrc = options.src
	let currentThumbnails = options.thumbnails
	let currentFilmstripFrames = options.filmstripFrames ?? 10
	let filmstripRequested = false
	let filmstripStartedForKey: string | null = null

	const isOnScreen = () => visible && !docHidden

	/* ── Paint filmstrip canvas ── */
	const paintFilmstrip = () => {
		if (!filmstripCanvas) return
		const rect = filmstripCanvas.getBoundingClientRect()
		const w = Math.round(rect.width)
		const h = 38
		if (w <= 0) return
		const dpr = Math.min(2, window.devicePixelRatio || 1)
		const targetW = Math.round(w * dpr)
		const targetH = Math.round(h * dpr)
		if (
			filmstripCanvas.width !== targetW ||
			filmstripCanvas.height !== targetH
		) {
			filmstripCanvas.width = targetW
			filmstripCanvas.height = targetH
		}
		const ctx = filmstripCanvas.getContext('2d')
		if (!ctx) return
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
		ctx.clearRect(0, 0, w, h)

		if (frames.length > 0) {
			const tileW = w / frames.length
			for (let i = 0; i < frames.length; i++) {
				drawCover(ctx, frames[i]!, i * tileW, 0, tileW + 0.6, h)
			}
			const grad = ctx.createLinearGradient(0, 0, 0, h)
			grad.addColorStop(0, 'rgba(0,0,0,0.22)')
			grad.addColorStop(0.5, 'rgba(0,0,0,0.04)')
			grad.addColorStop(1, 'rgba(0,0,0,0.28)')
			ctx.fillStyle = grad
			ctx.fillRect(0, 0, w, h)
		} else {
			ctx.fillStyle = 'rgba(24, 24, 27, 0.9)'
			ctx.fillRect(0, 0, w, h)
			ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
			for (let y = 3; y < h - 2; y += 4) {
				for (let x = 2; x < w - 2; x += 4) {
					const b = BAYER8[(((y >> 2) & 7) << 3) | ((x >> 2) & 7)]!
					if (b < 0.35 + 0.25 * Math.sin(x * 0.03)) ctx.fillRect(x, y, 1.5, 1.5)
				}
			}
		}

		const ratio = duration > 0 ? clamp01(currentTime / duration) : 0
		const playedX = ratio * w
		if (playedX < w) {
			ctx.fillStyle = 'rgba(9, 9, 11, 0.44)'
			ctx.fillRect(playedX, 0, w - playedX, h)
		}

		ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
		ctx.fillRect(Math.max(0, playedX - 1), 0, 2, h)

		if (duration > 0 && chapters.length > 1) {
			ctx.fillStyle = 'rgba(9, 9, 11, 0.92)'
			for (let i = 1; i < chapters.length; i++) {
				const cx = clamp01(chapters[i]!.time / duration) * w
				ctx.fillRect(Math.round(cx) - 1, 0, 2, h)
			}
		}
	}

	/* ── Paint magnified preview loupe ── */
	const paintLoupe = (ratio: number) => {
		if (!loupeCanvas) return
		const dpr = Math.min(2, window.devicePixelRatio || 1)
		const targetW = Math.round(VIDEO_THUMB_WIDTH * dpr)
		const targetH = Math.round(VIDEO_THUMB_HEIGHT * dpr)
		if (loupeCanvas.width !== targetW || loupeCanvas.height !== targetH) {
			loupeCanvas.width = targetW
			loupeCanvas.height = targetH
		}
		const ctx = loupeCanvas.getContext('2d')
		if (!ctx) return
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
		ctx.fillStyle = '#09090b'
		ctx.fillRect(0, 0, VIDEO_THUMB_WIDTH, VIDEO_THUMB_HEIGHT)

		if (frames.length > 0) {
			const idx = clamp(
				Math.round(ratio * (frames.length - 1)),
				0,
				frames.length - 1,
			)
			drawCover(ctx, frames[idx]!, 0, 0, VIDEO_THUMB_WIDTH, VIDEO_THUMB_HEIGHT)
		} else if (video && video.readyState >= 2) {
			try {
				ctx.drawImage(video, 0, 0, VIDEO_THUMB_WIDTH, VIDEO_THUMB_HEIGHT)
			} catch {
				// Non-CORS video: keep dark stage frame.
			}
		}
	}

	/* ── Spring driving Hairline (3px) <-> Optical Filmstrip (38px) + Loupe ── */
	const applyOpen = (v: number) => {
		const open = clamp01(v)
		if (railBox) {
			const h = 3 + open * 35
			const radius =
				999 * (1 - Math.min(1, open * 4)) + 8 * Math.min(1, open * 4)
			railBox.style.height = `${h.toFixed(2)}px`
			railBox.style.borderRadius = `${radius.toFixed(1)}px`
			railBox.style.borderColor = `rgba(255, 255, 255, ${(open * 0.18).toFixed(3)})`
		}
		if (filmstripCanvas) filmstripCanvas.style.opacity = open.toFixed(3)
		if (playedBar) playedBar.style.opacity = clamp01(1 - open * 2.2).toFixed(3)
		if (loupeWrap) {
			loupeWrap.style.opacity = open.toFixed(3)
			loupeWrap.style.transform = `translate3d(-50%, ${((1 - open) * 6).toFixed(2)}px, 0) scale(${(0.95 + open * 0.05).toFixed(3)})`
		}
	}

	const openSpring = createSpring(
		0,
		{ stiffness: 270, damping: 24 },
		() => applyOpen(openSpring.get()),
		0.002,
	)
	applyOpen(0)

	/* ── Optical 8×8 Bayer buffering veil (0% CPU when idle) ── */
	let bufferRaf = 0
	const stopBufferLoop = () => {
		if (bufferRaf) {
			cancelAnimationFrame(bufferRaf)
			bufferRaf = 0
		}
		if (bufferCanvas) {
			const ctx = bufferCanvas.getContext('2d')
			ctx?.clearRect(0, 0, bufferCanvas.width, bufferCanvas.height)
		}
	}

	const updateBufferLoop = () => {
		if (destroyed || !buffering || !isOnScreen() || reduced || !bufferCanvas) {
			stopBufferLoop()
			return
		}
		if (bufferRaf) return
		const ctx = bufferCanvas.getContext('2d')
		if (!ctx) return
		const gridCanvas = document.createElement('canvas')
		const gridCtx = gridCanvas.getContext('2d')
		if (!gridCtx) return

		let time = 0
		let last = 0
		let gCols = 0
		let gRows = 0
		let gridImg: ImageData | null = null
		let gridU32: Uint32Array | null = null

		const tick = (now: number) => {
			if (destroyed || !buffering || !isOnScreen() || reduced) {
				stopBufferLoop()
				return
			}
			const dt = last ? Math.min(1 / 24, (now - last) / 1000) : 1 / 60
			last = now
			time += dt

			const rect = bufferCanvas.getBoundingClientRect()
			const w = Math.round(rect.width)
			const h = Math.round(rect.height)
			if (w > 0 && h > 0) {
				const dpr = Math.min(2, window.devicePixelRatio || 1)
				const targetW = Math.round(w * dpr)
				const targetH = Math.round(h * dpr)
				if (bufferCanvas.width !== targetW || bufferCanvas.height !== targetH) {
					bufferCanvas.width = targetW
					bufferCanvas.height = targetH
				}
				const pitch = 3
				const cols = Math.max(1, Math.ceil(w / pitch))
				const rows = Math.max(1, Math.ceil(h / pitch))
				if (cols !== gCols || rows !== gRows || !gridImg || !gridU32) {
					gCols = cols
					gRows = rows
					gridCanvas.width = cols
					gridCanvas.height = rows
					gridImg = gridCtx.createImageData(cols, rows)
					gridU32 = new Uint32Array(gridImg.data.buffer)
				}
				const u32 = gridU32
				u32.fill(0)
				const scanU = ((time * 0.72) % 1.4) - 0.2
				for (let r = 0; r < rows; r++) {
					const v = (r + 0.5) / rows
					const bRow = (r & 7) << 3
					const rowOff = r * cols
					for (let c = 0; c < cols; c++) {
						const u = (c + 0.5) / cols
						const d = u - scanU
						const band = Math.exp(-(d * d) / 0.032)
						const sheen =
							0.14 + 0.12 * Math.sin(u * 5 + v * 3 + time * 1.4) + band * 0.42
						const bayer = BAYER8[bRow | (c & 7)]!
						const hit = clamp01((sheen - bayer + 0.05) / 0.14)
						if (hit > 0.02) {
							const alpha = hit * (0.28 + band * 0.46) * 255
							u32[rowOff + c] = packRgba(220, 228, 244, alpha)
						}
					}
				}
				gridCtx.putImageData(gridImg, 0, 0)
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
				ctx.clearRect(0, 0, w, h)
				ctx.imageSmoothingEnabled = false
				ctx.drawImage(gridCanvas, 0, 0, cols * pitch, rows * pitch)
			}
			bufferRaf = requestAnimationFrame(tick)
		}

		bufferRaf = requestAnimationFrame(tick)
	}

	/* ── 60fps direct-DOM playhead sync while playing ── */
	const syncProgress = (t: number, dur: number) => {
		currentTime = t
		duration = dur
		const pct = dur > 0 ? clamp01(t / dur) * 100 : 0
		const width = `${pct.toFixed(3)}%`
		if (playedBar) playedBar.style.width = width
		if (whisperFill) whisperFill.style.width = width
		if (railActive) paintFilmstrip()
	}

	let playRaf = 0
	const stopPlayLoop = () => {
		if (playRaf) {
			cancelAnimationFrame(playRaf)
			playRaf = 0
		}
	}

	const updatePlayLoop = () => {
		if (destroyed || !playing || !isOnScreen()) {
			stopPlayLoop()
			return
		}
		if (playRaf) return
		const step = () => {
			if (destroyed || !playing || !isOnScreen()) {
				stopPlayLoop()
				return
			}
			if (video) syncProgress(video.currentTime, video.duration || duration)
			playRaf = requestAnimationFrame(step)
		}
		playRaf = requestAnimationFrame(step)
	}

	/* ── Client-side filmstrip extraction (deferred until scrubber interaction or cached) ── */
	const cacheKeyFor = (
		src: string,
		thumbnails: readonly string[] | undefined,
		filmstripFrames: number,
	) =>
		thumbnails?.length
			? `thumbs:${thumbnails.join('|')}`
			: `video:${src}:${filmstripFrames}`

	const startExtraction = () => {
		const src = currentSrc
		const thumbnails = currentThumbnails
		const filmstripFrames = currentFilmstripFrames
		const cacheKey = cacheKeyFor(src, thumbnails, filmstripFrames)
		if (filmstripStartedForKey === cacheKey) return
		filmstripStartedForKey = cacheKey

		extractToken += 1
		const token = extractToken
		activeProbeCleanup?.()
		activeProbeCleanup = null

		const cached = getCachedFilmstrip(cacheKey)
		if (cached && cached.length > 0) {
			frames = cached
			paintFilmstrip()
			return
		}

		frames = []
		paintFilmstrip()

		if (thumbnails && thumbnails.length > 0) {
			const loaded: FrameSource[] = []
			const pendingImages: HTMLImageElement[] = []
			let done = 0
			const finish = () => {
				if (destroyed || token !== extractToken) return
				done += 1
				if (done === thumbnails.length) {
					const clean = loaded.filter(Boolean)
					if (clean.length > 0) {
						frames = clean
						setCachedFilmstrip(cacheKey, clean)
						paintFilmstrip()
					}
					if (activeProbeCleanup === cleanupImages) activeProbeCleanup = null
				}
			}
			const cleanupImages = () => {
				for (const img of pendingImages) {
					img.onload = null
					img.onerror = null
				}
				pendingImages.length = 0
			}
			activeProbeCleanup = cleanupImages
			thumbnails.forEach((url, idx) => {
				const img = new Image()
				pendingImages.push(img)
				img.decoding = 'async'
				img.onload = () => {
					img.onload = null
					img.onerror = null
					if (destroyed || token !== extractToken) return
					loaded[idx] = img
					finish()
				}
				img.onerror = () => {
					img.onload = null
					img.onerror = null
					finish()
				}
				img.src = url
			})
			return
		}

		if (!src || typeof document === 'undefined') return
		const count = clamp(filmstripFrames, 6, 16)
		const probe = document.createElement('video')
		probe.muted = true
		probe.playsInline = true
		probe.preload = 'auto'
		if (!isSameOriginUrl(src)) probe.crossOrigin = 'anonymous'

		let cancelPendingSeek: (() => void) | null = null
		const cleanupProbe = () => {
			cancelPendingSeek?.()
			cancelPendingSeek = null
			probe.onloadeddata = null
			probe.onerror = null
			probe.pause()
			probe.removeAttribute('src')
			probe.load()
		}
		activeProbeCleanup = cleanupProbe

		const extract = async () => {
			try {
				await new Promise<void>((resolve, reject) => {
					probe.onloadeddata = () => resolve()
					probe.onerror = () => reject(new Error('probe load failed'))
					probe.src = src
				})
				if (destroyed || token !== extractToken) return
				const dur = probe.duration
				if (!Number.isFinite(dur) || dur <= 0) return

				const collected: FrameSource[] = []
				for (let i = 0; i < count; i++) {
					if (destroyed || token !== extractToken) return
					const targetT =
						count === 1
							? dur * 0.5
							: (i / (count - 1)) * Math.max(0.05, dur - 0.14) + 0.06
					await new Promise<void>((resolve) => {
						let settled = false
						const done = () => {
							if (settled) return
							settled = true
							window.clearTimeout(timer)
							probe.removeEventListener('seeked', done)
							if (cancelPendingSeek === done) cancelPendingSeek = null
							resolve()
						}
						cancelPendingSeek = done
						const timer = window.setTimeout(done, 1500)
						probe.addEventListener('seeked', done, { once: true })
						try {
							probe.currentTime = clamp(targetT, 0, Math.max(0, dur - 0.05))
						} catch {
							done()
						}
					})
					if (destroyed || token !== extractToken) return

					const tile = document.createElement('canvas')
					tile.width = VIDEO_THUMB_WIDTH
					tile.height = VIDEO_THUMB_HEIGHT
					const tctx = tile.getContext('2d')
					if (!tctx) continue

					const vw = probe.videoWidth || VIDEO_THUMB_WIDTH
					const vh = probe.videoHeight || VIDEO_THUMB_HEIGHT
					const scale = Math.max(
						VIDEO_THUMB_WIDTH / vw,
						VIDEO_THUMB_HEIGHT / vh,
					)
					const cw = VIDEO_THUMB_WIDTH / scale
					const ch = VIDEO_THUMB_HEIGHT / scale
					tctx.drawImage(
						probe,
						(vw - cw) * 0.5,
						(vh - ch) * 0.5,
						cw,
						ch,
						0,
						0,
						VIDEO_THUMB_WIDTH,
						VIDEO_THUMB_HEIGHT,
					)
					if (i === 0) tctx.getImageData(0, 0, 1, 1)

					collected.push(tile)
					frames = [...collected]
					paintFilmstrip()
				}
				if (!destroyed && token === extractToken && collected.length > 0) {
					setCachedFilmstrip(cacheKey, collected)
					paintFilmstrip()
				}
			} catch {
				// Non-CORS video: stay cleanly on architectural Bayer rail.
			} finally {
				cleanupProbe()
				if (activeProbeCleanup === cleanupProbe) activeProbeCleanup = null
			}
		}

		void extract()
	}

	const ensureFilmstrip = () => {
		filmstripRequested = true
		startExtraction()
	}

	const syncSource = (
		src: string,
		thumbnails: readonly string[] | undefined,
		filmstripFrames: number,
	) => {
		currentSrc = src
		currentThumbnails = thumbnails
		currentFilmstripFrames = filmstripFrames
		const cacheKey = cacheKeyFor(src, thumbnails, filmstripFrames)
		// Always invalidate any in-flight extraction from a previous source before
		// checking the cache, so a late completion can never overwrite a cached hit.
		if (filmstripStartedForKey !== cacheKey) {
			extractToken += 1
			activeProbeCleanup?.()
			activeProbeCleanup = null
			filmstripStartedForKey = null
		}
		const cached = getCachedFilmstrip(cacheKey)
		if (cached && cached.length > 0) {
			filmstripStartedForKey = cacheKey
			frames = cached
			paintFilmstrip()
			return
		}
		if (filmstripStartedForKey === null) {
			frames = []
			paintFilmstrip()
		}
		if (filmstripRequested || (thumbnails && thumbnails.length > 0)) {
			startExtraction()
		}
	}

	/* ── Observers (visibility, viewport intersection, reduced motion, resize) ── */
	const io =
		typeof IntersectionObserver !== 'undefined'
			? new IntersectionObserver(([entry]) => {
					visible = entry?.isIntersecting ?? true
					updateBufferLoop()
					updatePlayLoop()
				})
			: null
	io?.observe(root)

	const onVisibilityChange = () => {
		docHidden = document.hidden
		updateBufferLoop()
		updatePlayLoop()
	}
	document.addEventListener('visibilitychange', onVisibilityChange)

	const media =
		typeof window !== 'undefined' && typeof window.matchMedia === 'function'
			? window.matchMedia('(prefers-reduced-motion: reduce)')
			: null
	const onReducedChange = () => {
		reduced = media?.matches ?? false
		updateBufferLoop()
		if (reduced) openSpring.jump(railActive ? 1 : 0)
	}
	media?.addEventListener('change', onReducedChange)

	const ro =
		typeof ResizeObserver !== 'undefined' && railHit
			? new ResizeObserver(() => paintFilmstrip())
			: null
	if (ro && railHit) ro.observe(railHit)

	syncSource(options.src, options.thumbnails, options.filmstripFrames ?? 10)

	return {
		setRailActive(active) {
			railActive = active
			if (active) {
				ensureFilmstrip()
				paintFilmstrip()
			}
			if (reduced) openSpring.jump(active ? 1 : 0)
			else openSpring.set(active ? 1 : 0)
		},
		setBuffering(active) {
			buffering = active
			updateBufferLoop()
		},
		setPlaying(next) {
			playing = next
			updatePlayLoop()
		},
		syncProgress,
		updateHover(clientX) {
			ensureFilmstrip()
			const dur = duration || video?.duration || 0
			if (!railHit || dur <= 0) return 0
			const rect = railHit.getBoundingClientRect()
			const ratio = clamp01((clientX - rect.left) / Math.max(1, rect.width))
			const t = ratio * dur
			if (needle) {
				needle.style.left = `${(ratio * 100).toFixed(3)}%`
				needle.style.opacity = '1'
			}
			if (loupeWrap) {
				const half = VIDEO_THUMB_WIDTH * 0.5 + 4
				const clampedX = clamp(
					ratio * rect.width,
					half,
					Math.max(half, rect.width - half),
				)
				loupeWrap.style.left = `${clampedX.toFixed(1)}px`
			}
			paintLoupe(ratio)
			return t
		},
		hideNeedle() {
			if (needle) needle.style.opacity = '0'
		},
		ensureFilmstrip,
		syncChapters(next) {
			chapters = [...next].sort((a, b) => a.time - b.time)
			paintFilmstrip()
		},
		syncSource,
		paintFilmstrip,
		destroy() {
			destroyed = true
			extractToken += 1
			activeProbeCleanup?.()
			activeProbeCleanup = null
			openSpring.stop()
			stopBufferLoop()
			stopPlayLoop()
			io?.disconnect()
			ro?.disconnect()
			document.removeEventListener('visibilitychange', onVisibilityChange)
			media?.removeEventListener('change', onReducedChange)
		},
	}
}
