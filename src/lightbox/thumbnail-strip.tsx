import type { JSX } from '@solidjs/web'

import { createEffect, createSignal, omit, onSettled } from 'solid-js'

import { useLightboxContext, type NavigationSource } from './context'
import { flushSync } from './flush-sync'
import { LightboxThumbnailStripCssVars } from './lightbox-css-vars'
import {
	LightboxContentDataAttributes,
	LightboxSlidesDataAttributes,
	LightboxThumbnailStripDataAttributes,
} from './lightbox-data-attributes'
import { inlineTrackTranslateX, readInlineScroll } from './lightbox-direction'
import {
	slidesGeometryIsUniform,
	slidesScrollProgressAt,
} from './lightbox-slides-geometry'
import {
	getScrollTimelineConstructor,
	measureThumbTravels,
	orderedThumbs,
	readComputedTranslateX,
	thumbTravelAtProgress,
	thumbTravelsEqual,
	trackTransform,
	trackTransformKeyframes,
} from './lightbox-thumbnail-strip-geometry'
import {
	LightboxThumbnailStripContext,
	type LightboxThumbnailStripSelectOptions,
} from './thumbnail-strip-context'

export interface LightboxThumbnailStripProps extends Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'ref' | 'style'
> {
	ref?: (el: HTMLDivElement) => void
	style?: JSX.CSSProperties
	/**
	 * When true (default), discrete navigation (thumbnail pointer, keyboard,
	 * Previous/Next) WAAPI-scrubs the track to the target index. When false,
	 * the strip follows the Slides jump via the scroll link.
	 */
	scrubOnSelect?: boolean
	/**
	 * Optional wrapper around the active-index commit so consumers can arm
	 * custom WAAPI (e.g. an indicator scrub) *before* `commit` jumps Slides.
	 * Track scrub still runs outside this callback. Defaults to invoking
	 * `commit` immediately.
	 */
	wrapSelectCommit?: (
		commit: () => void,
		slides: HTMLElement | null,
		index: number,
	) => void
}

/** Baked discrete-nav scrub timing (not a public prop: keep the API lean). */
const SCRUB_DURATION_MS = 450
const SCRUB_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'

/**
 * Headless scroll-linked thumbnail-strip.
 *
 * Always centers the active thumbnail under the strip midline (Photos-style).
 * Owns midline padding, overflow clip, Slides to track sync via native
 * `ScrollTimeline` + WAAPI (JS scroll to transform fallback when unavailable).
 * Keyboard / Previous / Next reuse the track scrub when mounted. Consumers style
 * flex/gap, thumb size, and optional midline chrome.
 */
export function LightboxThumbnailStrip(
	props: LightboxThumbnailStripProps,
): JSX.Element {
	const rest = omit(props, 'ref', 'style', 'scrubOnSelect', 'wrapSelectCommit')
	const ctx = useLightboxContext()

	let rootEl: HTMLElement | null = null
	let trackEl: HTMLElement | null = null
	const thumbs = new Map<number, HTMLElement>()
	/** Inline distance to center each thumb (see `inlineTrackTranslateX`). */
	let thumbTravels: number[] = []
	let linkAnim: Animation | null = null
	let scrubAnim: Animation | null = null
	/** True from scrub arm through scroll-link handoff (blocks attach / RO rebuild). */
	let scrubHold = false
	/** Re-run attach (JS scroll mirror) when ScrollTimeline is unavailable. */
	let reattach: (() => void) | null = null
	/** Mirrors Content's `data-zoomed` (held through the zoom-out animation). */
	let zoomed = false
	let raf = 0
	let syncFromScroll: (() => void) | null = null
	let usesScrollTimeline = false
	let activeIndexNow = 0
	/** The main effect has run: later track registrations must re-arm it. */
	let armed = false

	const [trackVersion, setTrackVersion] = createSignal(0)
	const [thumbVersion, setThumbVersion] = createSignal(0)
	const [scrubbing, setScrubbing] = createSignal(false)
	// Flipped on the first successful measure-and-sync, so consumer CSS can hide
	// the strip until the track genuinely cannot paint at a stale offset.
	const [positioned, setPositioned] = createSignal(false)

	createEffect(
		() => ctx.activeIndex(),
		(index) => {
			activeIndexNow = index
		},
	)

	const registerTrack = (node: HTMLElement | null) => {
		if (trackEl === node) return
		trackEl = node
		// Before the first effect run the effect reads `trackEl` itself.
		if (armed) setTrackVersion((v) => v + 1)
	}

	let thumbBumpRaf = 0
	const registerThumb = (index: number, node: HTMLElement | null) => {
		const prev = thumbs.get(index)
		if (node) {
			if (prev === node) return
			thumbs.set(index, node)
		} else if (prev) {
			thumbs.delete(index)
		} else {
			return
		}
		// Coalesce mount/unmount storms into one remeasure.
		if (thumbBumpRaf !== 0) return
		thumbBumpRaf = requestAnimationFrame(() => {
			thumbBumpRaf = 0
			setThumbVersion((v) => v + 1)
		})
	}

	/**
	 * Remeasure thumb centers + midline padding.
	 * @returns whether travel keyframes changed (ST must rebuild). Padding-only
	 * updates (window resize) return false so the live ScrollTimeline stays up.
	 */
	const measureThumbs = (): boolean => {
		const track = trackEl
		const root = rootEl
		if (!track) return false
		const dir = ctx.dir()

		const ordered = orderedThumbs(thumbs)
		const { travels, widths } = measureThumbTravels(ordered, dir)
		const travelsChanged = !thumbTravelsEqual(thumbTravels, travels)
		thumbTravels = travels

		const firstWidth = widths[0] ?? 0
		const lastWidth = widths[widths.length - 1] ?? firstWidth
		if (root && firstWidth > 0) {
			// Asymmetric pad so the first *and* last thumb (possibly different
			// widths) can both sit on the midline. Logical padding: the first
			// thumb pads the inline-start edge in both reading directions.
			const padStart = Math.max(0, (root.clientWidth - firstWidth) / 2)
			const padEnd = Math.max(0, (root.clientWidth - lastWidth) / 2)
			// Never `removeProperty('padding-inline')` here: CSSOM expands a
			// shorthand removal into its longhands, which would wipe the two
			// values just set.
			track.style.paddingInlineStart = `${padStart}px`
			track.style.paddingInlineEnd = `${padEnd}px`
		}

		const endTravel = travels[travels.length - 1] ?? 0
		track.style.setProperty(
			LightboxThumbnailStripCssVars.travel,
			`${inlineTrackTranslateX(endTravel, dir)}px`,
		)
		return travelsChanged
	}

	const syncNow = () => {
		if (scrubAnim) return
		const track = trackEl
		const slides = ctx.slidesViewportRef.current
		if (!track || !slides) return
		const dir = ctx.dir()

		const t = slidesScrollProgressAt(
			readInlineScroll(slides, dir),
			ctx.slidesGeometryRef.current,
		)
		const travel = thumbTravelAtProgress(thumbTravels, t)
		track.style.transform = trackTransform(travel, dir)
	}

	const scheduleSync = () => {
		if (raf !== 0) return
		raf = requestAnimationFrame(() => {
			raf = 0
			syncNow()
		})
	}

	/**
	 * Native Slides to track link via ScrollTimeline.
	 *
	 * Thumb scrubs *cancel* this link (not pause): a paused ScrollTimeline still
	 * retargets on the Slides jump and can win a frame over the DocumentTimeline
	 * scrub, so the whole strip flashes to the destination, then the scrub restarts.
	 * On scrub end we rebuild underneath the still-filling scrub, then drop it.
	 */
	const startLinkAnimation = (force = false): boolean => {
		const track = trackEl
		const slides = ctx.slidesViewportRef.current
		const ScrollTimeline = getScrollTimelineConstructor()
		const geometry = ctx.slidesGeometryRef.current
		const dir = ctx.dir()
		// While the active slide is zoomed the scaled media extends the Slides
		// scroller's scrollable overflow, and a ScrollTimeline maps progress over
		// that whole range, so the track would drift. Fall back to the measured JS
		// mirror until zoom rests (see the `data-zoomed` observer below).
		if (zoomed) {
			usesScrollTimeline = false
			return false
		}
		// ScrollTimeline progress is linear in scroll distance; variable-width
		// (snug) tracks need index-linear JS sync via slidesScrollProgress.
		if (
			!track ||
			!slides ||
			!ScrollTimeline ||
			!slidesGeometryIsUniform(geometry)
		) {
			usesScrollTimeline = false
			return false
		}

		const travels = thumbTravels
		if (travels.length === 0) {
			usesScrollTimeline = false
			return false
		}

		// Resize often only changes midline padding: keep the live ST effect.
		if (
			!force &&
			usesScrollTimeline &&
			linkAnim != null &&
			linkAnim.playState !== 'idle'
		) {
			return true
		}

		const keepPaused = scrubAnim != null || linkAnim?.playState === 'paused'

		// Pin the live translate before cancel: covers the gap until the new
		// effect is on the stack (scrub fill:forwards may already own transform).
		const pinnedX = readComputedTranslateX(track)
		track.style.transform = `translate3d(${pinnedX}px, 0, 0)`

		linkAnim?.cancel()
		linkAnim = null
		track.style.removeProperty('animation')

		// `inline`, not `x`: progress must run from the inline-start edge so it
		// stays index-aligned under RTL. Identical to `x` in LTR horizontal-tb.
		const timeline = new ScrollTimeline({ source: slides, axis: 'inline' })
		const effect = new KeyframeEffect(
			track,
			trackTransformKeyframes(travels, dir),
			// `duration` is ignored for scroll progress, but Firefox will not apply
			// a ScrollTimeline effect when duration is missing / 0.
			{ duration: 1, fill: 'both', easing: 'linear' },
		)
		const link = new Animation(effect, timeline)
		link.play()
		if (keepPaused) link.pause()
		linkAnim = link
		usesScrollTimeline = true
		return true
	}

	// Main attach: re-runs when the item count, direction, track or thumb set change.
	createEffect(
		() => {
			ctx.itemCount()
			ctx.dir()
			trackVersion()
			thumbVersion()
		},
		() => {
			armed = true
			let ro: ResizeObserver | undefined
			let scrollSlides: HTMLElement | null = null
			let onScroll: (() => void) | undefined
			syncFromScroll = syncNow

			const unbindScroll = () => {
				if (scrollSlides && onScroll) {
					scrollSlides.removeEventListener('scroll', onScroll)
				}
				scrollSlides = null
				onScroll = undefined
			}

			/**
			 * Update padding / travels; rebuild ST only when keyframes must change.
			 * Returns whether the track was actually positioned (bails report false
			 * so `data-positioned` can't land while the track still sits at 0).
			 */
			const refresh = (forceLink = false): boolean => {
				if (scrubHold || scrubAnim) return false

				const track = trackEl
				const slides = ctx.slidesViewportRef.current
				const root = rootEl
				if (!track || !slides || !root) return false

				// The Slides SSR shift stand-in is still on: a sync here would
				// position the track for slide 0. Bail; the retire's
				// `notifySlidesViewport` re-enters through the subscription.
				if (slides.hasAttribute(LightboxSlidesDataAttributes.ssrShift))
					return false

				const travelsChanged = measureThumbs()

				if (startLinkAnimation(forceLink || travelsChanged)) {
					unbindScroll()
					return true
				}

				// Fallback: continuous JS mirror of Slides scroll (no ScrollTimeline).
				linkAnim?.cancel()
				linkAnim = null
				usesScrollTimeline = false
				syncNow()
				if (scrollSlides !== slides) {
					unbindScroll()
					onScroll = () => {
						if (scrubHold || scrubAnim) return
						scheduleSync()
					}
					slides.addEventListener('scroll', onScroll, { passive: true })
					scrollSlides = slides
				}
				return true
			}

			// `data-positioned` must mean "the track really was positioned", not
			// "the positioning code ran": a late-registering viewport re-enters
			// through the subscription below.
			const refreshAndMark = (forceLink: boolean) => {
				if (refresh(forceLink)) setPositioned(true)
			}

			const attach = () => {
				if (scrubHold || scrubAnim) return

				const track = trackEl
				const root = rootEl
				if (!track || !root) return

				if (!ro) {
					ro = new ResizeObserver(() => {
						if (scrubHold || scrubAnim) return
						// Padding updates every time; ST rebuilds only if travels changed.
						refreshAndMark(false)
					})
					ro.observe(track)
					ro.observe(root)
				}

				refreshAndMark(true)
			}

			reattach = () => refreshAndMark(true)
			attach()
			const unsubscribe = ctx.subscribeSlidesViewport(() =>
				refreshAndMark(false),
			)

			return () => {
				unsubscribe()
				unbindScroll()
				ro?.disconnect()
				ro = undefined
				reattach = null
				syncFromScroll = null
				scrubHold = false
				scrubAnim?.cancel()
				scrubAnim = null
				linkAnim?.cancel()
				linkAnim = null
				usesScrollTimeline = false
				if (thumbBumpRaf !== 0) {
					cancelAnimationFrame(thumbBumpRaf)
					thumbBumpRaf = 0
				}
				if (raf !== 0) {
					cancelAnimationFrame(raf)
					raf = 0
				}
				const track = trackEl
				if (track) {
					track.style.removeProperty('transform')
					track.style.removeProperty('animation')
					track.style.removeProperty('padding-inline-start')
					track.style.removeProperty('padding-inline-end')
					track.style.removeProperty(LightboxThumbnailStripCssVars.travel)
				}
			}
		},
	)

	// Zoom awareness for the scroll link. `zoom-chrome.ts` publishes
	// `data-zoomed` on Content frame-accurately, so an attribute observer is the
	// cheapest correct signal. On every flip, re-attach: `startLinkAnimation`
	// refuses the ScrollTimeline while zoomed, so refresh drops to the measured
	// JS mirror, and re-arms the timeline once zoom rests. A flip during a thumb
	// scrub is a no-op (refresh guards on the scrub hold).
	//
	// Unzoom waits for the scroll range to shrink back before re-arming: WebKit
	// keeps the zoomed media's overflow in `scrollWidth` for a few frames after
	// the transform lands at rest.
	onSettled(() => {
		const dialog = ctx.dialogElementRef.current
		if (!dialog || typeof MutationObserver !== 'function') return

		let baseline: { scrollWidth: number; clientWidth: number } | null = null
		let settleRaf = 0
		const cancelSettle = () => {
			if (settleRaf !== 0) cancelAnimationFrame(settleRaf)
			settleRaf = 0
		}
		const unzoom = () => {
			cancelSettle()
			baseline = null
			zoomed = false
			reattach?.()
		}

		const sync = () => {
			const isZoomed = dialog.hasAttribute(LightboxContentDataAttributes.zoomed)
			if (isZoomed) {
				cancelSettle()
				if (zoomed) return
				const slides = ctx.slidesViewportRef.current
				baseline = slides
					? { scrollWidth: slides.scrollWidth, clientWidth: slides.clientWidth }
					: null
				zoomed = true
				reattach?.()
				return
			}
			if (!zoomed || settleRaf !== 0) return
			const start = performance.now()
			const waitForRange = () => {
				settleRaf = 0
				const slides = ctx.slidesViewportRef.current
				const settled =
					!slides ||
					!baseline ||
					slides.clientWidth !== baseline.clientWidth ||
					slides.scrollWidth <= baseline.scrollWidth ||
					performance.now() - start > 1000
				if (settled) unzoom()
				else settleRaf = requestAnimationFrame(waitForRange)
			}
			waitForRange()
		}

		// Covers a strip mounted mid-zoom (flag starts unzoomed).
		sync()
		const observer = new MutationObserver(sync)
		observer.observe(dialog, {
			attributes: true,
			attributeFilter: [LightboxContentDataAttributes.zoomed],
		})
		return () => {
			observer.disconnect()
			cancelSettle()
			zoomed = false
		}
	})

	const selectIndex = (
		index: number,
		options?: LightboxThumbnailStripSelectOptions,
	) => {
		const { source = 'thumbnail' } = options ?? {}
		if (index === activeIndexNow || ctx.navigationLockedRef.current) return

		const track = trackEl
		const link = linkAnim
		const slides = ctx.slidesViewportRef.current
		const dir = ctx.dir()
		const reduceMotion =
			typeof matchMedia === 'function' &&
			matchMedia('(prefers-reduced-motion: reduce)').matches

		// Both physical translateX values, used symmetrically: direction only
		// enters via the travel the destination is derived from.
		const fromX = track ? readComputedTranslateX(track) : 0
		const toX = inlineTrackTranslateX(thumbTravels[index] ?? 0, dir)
		const canScrub =
			(props.scrubOnSelect ?? true) &&
			!reduceMotion &&
			track != null &&
			typeof track.animate === 'function' &&
			Math.abs(fromX - toX) >= 0.5

		let scrub: Animation | undefined

		if (canScrub && track) {
			scrubAnim?.cancel()
			scrubHold = true
			// Pin, then *cancel* the scroll link. Pause is not enough on Safari:
			// the paused ScrollTimeline still retargets when Slides jump and can
			// paint the destination translate for a frame above/beside the scrub.
			track.style.transform = `translate3d(${fromX}px, 0, 0)`
			void track.offsetWidth
			link?.cancel()
			linkAnim = null
			usesScrollTimeline = false

			const anim = track.animate(
				[
					{ transform: `translate3d(${fromX}px, 0, 0)` },
					{ transform: `translate3d(${toX}px, 0, 0)` },
				],
				{
					duration: SCRUB_DURATION_MS,
					easing: SCRUB_EASING,
					fill: 'forwards',
				},
			)
			// Hold on the first frame until the index commit starts.
			anim.pause()
			anim.currentTime = 0
			scrubAnim = anim
			scrub = anim

			const releaseToScrollLink = () => {
				if (scrubAnim !== anim) return
				try {
					anim.commitStyles()
				} catch {
					/* commitStyles can throw if the effect was already cleared */
				}

				// Keep the DocumentTimeline scrub on the stack (fill:forwards) while
				// arming a new ScrollTimeline underneath. Safari often paints
				// keyframe 0 on a fresh scroll link: the scrub hides that frame.
				scrubAnim = null
				measureThumbs()
				const linked = startLinkAnimation()
				const liveLink = linkAnim as Animation | null

				const dropScrub = () => {
					// A newer scrub took over: leave its hold/animation alone.
					if (scrubAnim) return
					anim.cancel()
					track.style.removeProperty('transform')
					scrubHold = false
					setScrubbing(false)
				}

				if (linked && liveLink) {
					void liveLink.ready.then(() => {
						requestAnimationFrame(() => {
							requestAnimationFrame(dropScrub)
						})
					})
					return
				}

				// No ScrollTimeline: pin destination and use the JS scroll mirror.
				anim.cancel()
				track.style.transform = `translate3d(${toX}px, 0, 0)`
				syncFromScroll?.()
				scrubHold = false
				setScrubbing(false)
				reattach?.()
			}

			void anim.finished.then(
				() => {
					if (scrubAnim !== anim) return
					releaseToScrollLink()
				},
				() => {
					if (scrubAnim !== anim) return
					track.style.transform = `translate3d(${toX}px, 0, 0)`
					anim.cancel()
					scrubAnim = null
					measureThumbs()
					if (!startLinkAnimation()) {
						syncFromScroll?.()
						reattach?.()
					} else {
						track.style.removeProperty('transform')
					}
					scrubHold = false
					setScrubbing(false)
				},
			)
		}

		const commit = () => {
			flushSync(() => {
				activeIndexNow = index
				ctx.setActiveIndex(index, source)
			})
		}

		if (props.wrapSelectCommit) {
			props.wrapSelectCommit(commit, slides, index)
		} else {
			commit()
		}

		// Play after commit so wrapSelectCommit cannot flush a setScrubbing
		// render between pause(0) and play.
		scrub?.play()
		if (scrub) setScrubbing(true)
	}

	// Publish so Root's `navigate` (Content keyboard / Previous / Next) can
	// reuse the scrub path.
	onSettled(() => {
		const stripSelect = (index: number, source: NavigationSource) => {
			selectIndex(index, { source })
		}
		ctx.thumbnailStripSelectRef.current = stripSelect
		return () => {
			if (ctx.thumbnailStripSelectRef.current === stripSelect) {
				ctx.thumbnailStripSelectRef.current = null
			}
		}
	})

	return (
		<LightboxThumbnailStripContext
			value={{ registerTrack, registerThumb, selectIndex }}
		>
			<div
				{...{ [LightboxThumbnailStripDataAttributes.root]: '' }}
				{...rest}
				ref={(el) => {
					rootEl = el
					props.ref?.(el)
				}}
				// Structural: clip padded track; relative for consumer midline chrome.
				// Consumers size the root (width / stretch) so midline padding can
				// measure against the intended viewport.
				style={{ position: 'relative', overflow: 'clip', ...props.style }}
				data-scrubbing={scrubbing() ? '' : undefined}
				data-positioned={positioned() ? '' : undefined}
			/>
		</LightboxThumbnailStripContext>
	)
}
