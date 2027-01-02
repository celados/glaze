/**
 * `Lightbox`: the root, ported from ramka's `lightbox-root.tsx`.
 *
 * Owns open state, the active item, the item / trigger / caption registries,
 * scroll lock, return focus, and the open/close choreography: a View
 * Transition morph from the trigger when the browser supports it, else the
 * parts' own CSS enter/exit animations.
 *
 * Dropped from ramka: detached-trigger handles, open payloads, virtual
 * slides, the lazy morph/zoom chunks (imported directly) and SSR paths.
 */
import type { JSX } from '@solidjs/web'

import {
	createEffect,
	createMemo,
	createSignal,
	flush,
	onCleanup,
	onSettled,
	untrack,
} from 'solid-js'

import type { TextDirection } from './lightbox-direction'
import type { SlidesGeometry } from './lightbox-slides-geometry'
import type { LightboxViewTransitionPreset } from './vt-timing'

import {
	LightboxContext,
	type ActiveZoomControls,
	type LightboxCloseOptions,
	type LightboxContextValue,
	type LightboxTriggerMatch,
	type LightboxTriggerRegistration,
	type NavigationSource,
	type PublishActiveZoom,
} from './context'
import { isAndroidBlinkSnapshotRoot } from './is-android-blink'
import { findDestinationMorphTarget } from './morph-target'
import { ref, type Ref } from './ref'
import { waitForStableTrigger } from './reveal-wait'
import { scheduleWarmUp } from './schedule-warm-up'
import {
	resolveScrollTriggerOption,
	resolveTriggerIndex,
	scrollTriggerEl,
	type ScrollTriggerIntoView,
	type ScrollTriggerMoment,
	type ScrollTriggerReveal,
} from './scroll-trigger'
import {
	createViewTransitionMorph,
	type ViewTransitionMorph,
	type ViewTransitionMorphConfig,
} from './use-view-transition-morph'
import { shouldYieldBeforeCapture } from './vt-capture-yield'
import {
	DEFAULT_DECODE_MAX_WAIT,
	isLowEndDevice,
	supportsViewTransitions,
} from './vt-constants'
import { ensureVtStructuralStyles } from './vt-structural-styles'

export interface LightboxBeforeOpenContext {
	/** The element the open morph lands on, when known. */
	destination: Element | null
	/** Aborted when the open is superseded. */
	signal: AbortSignal
}

export interface LightboxBeforeCloseContext {
	destination: Element | null
}

export interface LightboxProps {
	children?: JSX.Element
	/** Initial open state when uncontrolled. @default false */
	defaultOpen?: boolean
	/** Controlled open state. */
	open?: boolean
	/** Fires when the lightbox asks to open or close. */
	onOpenChange?: (open: boolean) => void
	/** Fires when the open or close transition has finished. */
	onOpenChangeComplete?: (open: boolean) => void
	/** The active item's `itemId` when uncontrolled. */
	defaultValue?: string
	/** Controlled active item, by `itemId`. */
	value?: string
	onValueChange?: (
		value: string,
		details: { index: number; source: NavigationSource },
	) => void
	/** Wrap from the last item to the first. @default false */
	loop?: boolean
	/** Reading direction for scroll geometry, the strip and arrow keys. */
	dir?: TextDirection
	/**
	 * Morph from the trigger with a View Transition; a preset name picks the
	 * timing. @default true
	 */
	viewTransition?: boolean | LightboxViewTransitionPreset
	/** When to scroll the page so the matching trigger is in view. */
	scrollTriggerIntoView?: ScrollTriggerIntoView
	/**
	 * Which trigger a close morphs back to: the active item's, the one that
	 * opened, or the closest registered one. @default 'active'
	 */
	morphTo?: 'active' | 'origin' | 'closest'
	/**
	 * Hold the open morph until the destination image decodes (`true`: up to
	 * the default wait; a number: up to that many ms). @default true
	 */
	awaitImageDecode?: boolean | number
	onBeforeOpen?: (ctx: LightboxBeforeOpenContext) => void | Promise<void>
	onBeforeClose?: (ctx: LightboxBeforeCloseContext) => void
}

function runAfterAnimations(
	el: HTMLElement | null,
	gen: number,
	genRef: Ref<number>,
	onDone: () => void,
): void {
	if (!el) {
		onDone()
		return
	}
	void Promise.allSettled(el.getAnimations().map((a) => a.finished)).then(
		() => {
			if (genRef.current === gen) onDone()
		},
	)
}

function pickTriggerRegistration(
	regs: LightboxTriggerRegistration[] | undefined,
	preferred: HTMLElement | null,
): LightboxTriggerRegistration | null {
	let pick: LightboxTriggerRegistration | null = null
	if (!regs) return pick
	for (let i = regs.length - 1; i >= 0; i -= 1) {
		const reg = regs[i]!
		if (!reg.element?.isConnected) continue
		if (reg.element === preferred) return reg
		pick ??= reg
	}
	return pick
}

let rootCount = 0

export function Lightbox(props: LightboxProps): JSX.Element {
	const baseId = `lightbox-${++rootCount}`

	const dir = () => props.dir ?? 'ltr'
	const loop = () => props.loop ?? false
	const morphTo = () => props.morphTo ?? 'active'
	const viewTransitionProp = () => props.viewTransition ?? true
	const decodeMaxWait = () => {
		const value = props.awaitImageDecode ?? true
		return value === false
			? 0
			: value === true
				? DEFAULT_DECODE_MAX_WAIT
				: Math.max(0, value)
	}
	const beforeOpenAbortRef = ref<AbortController | null>(null)
	const onBeforeOpenRef = {
		get current() {
			return props.onBeforeOpen
		},
	}

	// ── Open state ───────────────────────────────────────────────────────────
	const isControlledOpen = () => props.open !== undefined
	const [uncontrolledOpen, setUncontrolledOpen] = createSignal(
		props.defaultOpen ?? false,
	)
	const open = createMemo(() =>
		isControlledOpen() ? Boolean(props.open) : uncontrolledOpen(),
	)
	// ── Items and position ───────────────────────────────────────────────────
	const itemIndexById = new Map<string, number>()
	const itemIdByIndex = new Map<number, string>()
	const indexOfItemId = (itemId: string) => itemIndexById.get(itemId)
	// solid-guard-ignore hidden-state: itemIdByIndex mutations always bump registryVersion, which reactive readers (activeItemId, morphTargetElement) track
	const itemIdAt = (index: number) => itemIdByIndex.get(index)

	const [position, setPosition] = createSignal(
		{ index: 0, itemId: props.value ?? props.defaultValue },
		{ equals: (a, b) => a.index === b.index && a.itemId === b.itemId },
	)
	// Bumped whenever the id registry changes, so a controlled `value` that
	// names a late-registering item resolves.
	const [registryVersion, bumpRegistry] = createSignal(0, { equals: false })
	const activeIndex = createMemo(() => {
		registryVersion()
		const value = props.value
		if (value !== undefined) {
			const index = itemIndexById.get(value)
			if (index !== undefined) return index
		}
		return position().index
	})
	const activeItemId = createMemo(() => {
		registryVersion()
		if (props.value !== undefined) return props.value
		return itemIdByIndex.get(position().index) ?? position().itemId
	})
	// Imperative reads from callbacks (gesture, registry, transition code). The
	// reactive consumers read the memos themselves.
	const peekActiveIndex = () => untrack(activeIndex)
	const peekActiveItemId = () => untrack(activeItemId)

	let navIndex = 0
	let navDirection: 'forward' | 'backward' = 'forward'
	const direction = createMemo(() => {
		const index = activeIndex()
		if (index !== navIndex) {
			navDirection = index > navIndex ? 'forward' : 'backward'
			navIndex = index
		}
		return navDirection
	})

	const navigationLockedRef = ref(false)
	const setActiveIndex = (index: number, source: NavigationSource) => {
		if (
			navigationLockedRef.current &&
			(source === 'keyboard' || source === 'thumbnail' || source === 'button')
		) {
			return
		}
		const itemId = itemIdAt(index)
		setPosition({ index, itemId })
		if (itemId !== undefined && itemId !== peekActiveItemId()) {
			props.onValueChange?.(itemId, { index, source })
		}
	}

	// Counted per index: when mounted items swap indexes, Solid runs one item's
	// cleanup and re-registration before the next, so a plain set would let the
	// second cleanup erase the first item's new registration.
	const registeredItems = new Map<number, number>()
	const [itemCount, setItemCount] = createSignal(0)
	const registerItem = (index: number) => {
		registeredItems.set(index, (registeredItems.get(index) ?? 0) + 1)
		setItemCount(registeredItems.size)
		return () => {
			const left = (registeredItems.get(index) ?? 1) - 1
			if (left > 0) registeredItems.set(index, left)
			else registeredItems.delete(index)
			setItemCount(registeredItems.size)
		}
	}

	let tablistCount = 0
	const [hasTablist, setHasTablist] = createSignal(false)
	const registerTablist = () => {
		tablistCount += 1
		setHasTablist(true)
		return () => {
			tablistCount = Math.max(0, tablistCount - 1)
			if (tablistCount === 0) setHasTablist(false)
		}
	}

	const captions = new Map<number, JSX.Element>()
	const [captionVersion, bumpCaptions] = createSignal(0, { equals: false })
	const registerCaption = (index: number, caption: JSX.Element) => {
		captions.set(index, caption)
		bumpCaptions(0)
		return () => {
			if (captions.get(index) === caption) captions.delete(index)
			bumpCaptions(0)
		}
	}
	const captionAt = (index: number) => {
		captionVersion()
		return captions.get(index)
	}

	// ── Mount / preparing ────────────────────────────────────────────────────
	const initialOpen = props.open ?? props.defaultOpen ?? false
	const [mounted, setMounted] = createSignal(initialOpen)
	const [preparing, setPreparing] = createSignal(false)
	const closeGenRef = ref(0)
	let closeFocusVisible: boolean | undefined
	let closeFocusItemId: string | null = null

	// ── Element refs ─────────────────────────────────────────────────────────
	const dialogElementRef = ref<HTMLElement | null>(null)
	const stageElementRef = ref<HTMLElement | null>(null)
	const backdropElementRef = ref<HTMLElement | null>(null)
	const triggerMorphElementsRef = ref(new WeakMap<HTMLElement, HTMLElement>())
	const activeItemElementRef = ref<HTMLElement | null>(null)
	const itemMorphElementsRef = ref(new WeakMap<HTMLElement, HTMLElement>())
	const destinationMorphElementRef = ref<HTMLElement | null>(null)
	const openingTriggerIndexRef = ref(0)
	const openingTriggerElementRef = ref<HTMLElement | null>(null)
	const openingTriggerImageRef = ref<HTMLImageElement | null>(null)

	// ── Triggers ─────────────────────────────────────────────────────────────
	const keyedTriggers = new Map<string, LightboxTriggerRegistration[]>()
	const overflowTriggers = new Map<string, LightboxTriggerRegistration[]>()

	const findTrigger = (itemId: string): LightboxTriggerMatch | null => {
		const origin = openingTriggerElementRef.current
		const own = pickTriggerRegistration(keyedTriggers.get(itemId), origin)
		if (own?.element)
			return { element: own.element, image: own.image, standIn: false }
		const standIn = pickTriggerRegistration(
			overflowTriggers.get(itemId),
			origin,
		)
		return standIn?.element
			? { element: standIn.element, image: null, standIn: true }
			: null
	}
	const triggerAt = (index: number): LightboxTriggerMatch | null => {
		const itemId = itemIdAt(index)
		return itemId === undefined ? null : findTrigger(itemId)
	}

	const focusReturnTarget = (target: HTMLElement | null | undefined) => {
		let el = target?.isConnected ? target : null
		if (!el && closeFocusItemId !== null) {
			const origin = openingTriggerElementRef.current
			el =
				(
					pickTriggerRegistration(
						keyedTriggers.get(closeFocusItemId),
						origin,
					) ??
					pickTriggerRegistration(
						overflowTriggers.get(closeFocusItemId),
						origin,
					)
				)?.element ?? null
		}
		if (!el && openingTriggerElementRef.current?.isConnected)
			el = openingTriggerElementRef.current
		closeFocusItemId = null
		if (!openingTriggerElementRef.current?.isConnected) {
			openingTriggerElementRef.current = null
			openingTriggerImageRef.current = null
		}
		if (!el) {
			closeFocusVisible = undefined
			return
		}
		const options: FocusOptions & { focusVisible?: boolean } = {
			preventScroll: true,
		}
		if (closeFocusVisible !== undefined)
			options.focusVisible = closeFocusVisible
		closeFocusVisible = undefined
		el.focus(options)
	}

	// ── Open-complete subscribers ────────────────────────────────────────────
	const openTransitionPendingRef = ref(false)
	const openCompleteListeners = new Set<() => void>()
	const subscribeOpenComplete = (listener: () => void) => {
		openCompleteListeners.add(listener)
		return () => {
			openCompleteListeners.delete(listener)
		}
	}
	const settleOpenTransition = () => {
		openTransitionPendingRef.current = false
		openCompleteListeners.forEach((listener) => listener())
	}

	// ── Scroll lock ──────────────────────────────────────────────────────────
	let scrollLockCleanup: (() => void) | null = null
	let selectionGuardCleanup: (() => void) | null = null
	const applySelectionGuard = () => {
		if (selectionGuardCleanup || !scrollLockCleanup) return
		if (typeof navigator === 'undefined' || navigator.maxTouchPoints <= 0)
			return
		const html = document.documentElement
		const originalUserSelect = html.style.userSelect
		const originalWebkitUserSelect = html.style.getPropertyValue(
			'-webkit-user-select',
		)
		html.style.userSelect = 'none'
		html.style.setProperty('-webkit-user-select', 'none')
		selectionGuardCleanup = () => {
			html.style.userSelect = originalUserSelect
			if (originalWebkitUserSelect)
				html.style.setProperty('-webkit-user-select', originalWebkitUserSelect)
			else html.style.removeProperty('-webkit-user-select')
		}
	}
	const lockScroll = (options?: { deferSelectionGuard?: boolean }) => {
		if (scrollLockCleanup || typeof document === 'undefined') return
		const html = document.documentElement
		const body = document.body
		const scrollbarWidth = Math.max(0, window.innerWidth - html.clientWidth)
		const originalOverflow = html.style.overflow
		const originalPaddingInlineEnd = body.style.paddingInlineEnd
		html.style.overflow = 'hidden'
		if (scrollbarWidth > 0) {
			const currentPadding =
				parseFloat(window.getComputedStyle(body).paddingInlineEnd) || 0
			body.style.paddingInlineEnd = `${currentPadding + scrollbarWidth}px`
		}
		scrollLockCleanup = () => {
			html.style.overflow = originalOverflow
			body.style.paddingInlineEnd = originalPaddingInlineEnd
		}
		if (!options?.deferSelectionGuard) applySelectionGuard()
	}
	const unlockScroll = () => {
		selectionGuardCleanup?.()
		selectionGuardCleanup = null
		scrollLockCleanup?.()
		scrollLockCleanup = null
	}

	const notifyBeforeClose = () => {
		props.onBeforeClose?.({
			destination: findDestinationMorphTarget(
				activeItemElementRef.current,
				itemMorphElementsRef.current,
				destinationMorphElementRef.current,
			),
		})
	}

	// ── Slides bridge ────────────────────────────────────────────────────────
	const slidesViewportRef = ref<HTMLElement | null>(null)
	const slidesGeometryRef = ref<SlidesGeometry>({
		offsets: [],
		base: 0,
		step: 1,
		count: 0,
	} as SlidesGeometry)
	const slidesViewportListeners = new Set<() => void>()
	const subscribeSlidesViewport = (listener: () => void) => {
		slidesViewportListeners.add(listener)
		return () => {
			slidesViewportListeners.delete(listener)
		}
	}
	const notifySlidesViewport = () =>
		slidesViewportListeners.forEach((listener) => listener())
	const thumbnailStripSelectRef = ref<
		((index: number, source: NavigationSource) => void) | null
	>(null)
	const navigate = (index: number, source: NavigationSource) => {
		const stripSelect = thumbnailStripSelectRef.current
		if (stripSelect) stripSelect(index, source)
		else setActiveIndex(index, source)
	}

	// ── Scroll the page to the trigger ───────────────────────────────────────
	let openRevealAbort: AbortController | null = null
	const itemCountForClose = () =>
		// solid-guard-ignore hidden-state: itemIdByIndex mutations always bump registryVersion, which morphTargetElement tracks before calling resolveCloseTriggerElement
		Math.max(untrack(itemCount), itemIdByIndex.size)
	const resolveCloseTriggerIndex = () =>
		resolveTriggerIndex(
			peekActiveIndex(),
			untrack(morphTo),
			openingTriggerIndexRef.current,
			(index) => triggerAt(index) !== null,
			itemCountForClose(),
		)
	const resolveCloseTriggerElement = (): HTMLElement | null =>
		triggerAt(resolveCloseTriggerIndex())?.element ?? null

	const requestReveal = (
		reveal: ScrollTriggerReveal,
		reason: ScrollTriggerMoment,
		signal: AbortSignal,
	): { wait: Promise<unknown> | null } | null => {
		const index = peekActiveIndex()
		const itemId = itemIdAt(index)
		if (itemId === undefined) return null
		const result = reveal({ itemId, index, payload: undefined, reason, signal })
		if (result === false) return null
		return {
			wait:
				result && typeof (result as Promise<unknown>).then === 'function'
					? (result as Promise<unknown>)
					: null,
		}
	}

	const scrollTriggerForMoment = (moment: 'onChange' | 'onOpenComplete') => {
		const scroll = resolveScrollTriggerOption(
			props.scrollTriggerIntoView ?? null,
			moment,
		)
		if (!scroll) return
		const el = resolveCloseTriggerElement()
		if (el) {
			scrollTriggerEl(el, scroll)
			return
		}
		if (!scroll.reveal) return
		openRevealAbort?.abort()
		const controller = new AbortController()
		openRevealAbort = controller
		requestReveal(scroll.reveal, moment, controller.signal)
	}

	// Follow navigation with the page scroll (debounced past a fling).
	let scrollSyncPrev = { open: initialOpen, activeIndex: 0 }
	let scrollSyncTimer = 0
	createEffect(
		() => ({ open: open(), activeIndex: activeIndex(), morphTo: morphTo() }),
		(next) => {
			const prev = scrollSyncPrev
			scrollSyncPrev = { open: next.open, activeIndex: next.activeIndex }
			const cleanup = () => {
				openRevealAbort?.abort()
				openRevealAbort = null
			}
			if (
				!resolveScrollTriggerOption(
					props.scrollTriggerIntoView ?? null,
					'onChange',
				)
			)
				return cleanup
			if (!next.open || !prev.open || prev.activeIndex === next.activeIndex)
				return cleanup
			window.clearTimeout(scrollSyncTimer)
			const index = next.activeIndex
			scrollSyncTimer = window.setTimeout(() => {
				if (!scrollSyncPrev.open || scrollSyncPrev.activeIndex !== index) return
				scrollTriggerForMoment('onChange')
			}, 120)
			return () => {
				window.clearTimeout(scrollSyncTimer)
				cleanup()
			}
		},
	)

	// ── Active zoom ──────────────────────────────────────────────────────────
	const [activeZoom, setActiveZoom] = createSignal<ActiveZoomControls | null>(
		null,
	)
	const activeZoomRef = ref<ActiveZoomControls | null>(null)
	const publishActiveZoom: PublishActiveZoom = (next) => {
		const value =
			typeof next === 'function' ? next(activeZoomRef.current) : next
		activeZoomRef.current = value
		setActiveZoom(() => value)
	}

	// ── Commits (the morph runs them inside flushSync) ───────────────────────
	const writeOpen = (next: boolean) => {
		if (!isControlledOpen()) setUncontrolledOpen(next)
		props.onOpenChange?.(next)
	}
	const commitOpen = () => {
		setMounted(true)
		lockScroll()
		writeOpen(true)
	}
	const commitPrepare = () => {
		setMounted(true)
		setPreparing(true)
	}
	const commitReveal = () => {
		setPreparing(false)
		setMounted(true)
		lockScroll({ deferSelectionGuard: true })
		writeOpen(true)
	}
	const commitAbortPrepare = () => {
		setPreparing(false)
		setMounted(false)
	}
	const commitClose = () => {
		writeOpen(false)
		if (isAndroidBlinkSnapshotRoot()) setPreparing(true)
		else setMounted(false)
	}
	const handleOpenComplete = () => {
		applySelectionGuard()
		settleOpenTransition()
		props.onOpenChangeComplete?.(true)
	}
	const handleCloseComplete = (triggerEl: HTMLElement | undefined) => {
		unlockScroll()
		setPreparing(false)
		setMounted(false)
		if (shouldYieldBeforeCapture())
			requestAnimationFrame(() => focusReturnTarget(triggerEl))
		else focusReturnTarget(triggerEl)
		props.onOpenChangeComplete?.(false)
	}

	let morph: ViewTransitionMorph | null = null
	const morphConfig = (): ViewTransitionMorphConfig => ({
		scrollTriggerIntoView: props.scrollTriggerIntoView ?? null,
		decodeMaxWait: decodeMaxWait(),
		onBeforeOpenRef,
		beforeOpenAbortRef,
		triggerAt,
		resolveCloseTriggerIndex,
		triggerMorphElementsRef,
		activeItemElementRef,
		itemMorphElementsRef,
		destinationMorphElementRef,
		openingTriggerIndexRef,
		openingTriggerElementRef,
		transitionPreset: viewTransitionProp(),
		closeGenRef,
		commitPrepare,
		commitReveal,
		commitAbortPrepare,
		commitClose,
		scrollTriggerOnOpenComplete: () => scrollTriggerForMoment('onOpenComplete'),
		onOpenComplete: handleOpenComplete,
		onCloseComplete: handleCloseComplete,
		activeZoomRef,
	})

	const willUseViewTransition = () =>
		!!viewTransitionProp() && supportsViewTransitions() && !isLowEndDevice()

	let lastInternalOpen = initialOpen

	const setOpenNow = (nextOpen: boolean, options?: LightboxCloseOptions) => {
		closeGenRef.current += 1
		closeFocusVisible = nextOpen ? undefined : options?.focusVisible
		beforeOpenAbortRef.current?.abort()
		beforeOpenAbortRef.current = null
		lastInternalOpen = nextOpen
		if (nextOpen) {
			openTransitionPendingRef.current = true
			closeFocusItemId = null
		} else {
			settleOpenTransition()
			notifyBeforeClose()
			closeFocusItemId = itemIdAt(resolveCloseTriggerIndex()) ?? null
		}

		if (willUseViewTransition()) {
			ensureVtStructuralStyles()
			morph ??= createViewTransitionMorph(morphConfig)
			if (nextOpen) morph.open()
			else morph.close()
			return
		}

		if (nextOpen) {
			commitOpen()
			flush()
			const gen = closeGenRef.current
			requestAnimationFrame(() => {
				if (closeGenRef.current !== gen) return
				runAfterAnimations(dialogElementRef.current, gen, closeGenRef, () => {
					scrollTriggerForMoment('onOpenComplete')
					settleOpenTransition()
					props.onOpenChangeComplete?.(true)
				})
			})
		} else {
			const closeTrigger = triggerAt(resolveCloseTriggerIndex())?.element
			const closeScroll = resolveScrollTriggerOption(
				props.scrollTriggerIntoView ?? null,
				'onClose',
			)
			if (closeScroll) scrollTriggerEl(closeTrigger, closeScroll)
			writeOpen(false)
			flush()
			const gen = closeGenRef.current
			runAfterAnimations(dialogElementRef.current, gen, closeGenRef, () => {
				setMounted(false)
				unlockScroll()
				requestAnimationFrame(() => focusReturnTarget(closeTrigger))
				props.onOpenChangeComplete?.(false)
			})
		}
	}

	let revealWait: AbortController | null = null
	const setOpen = (nextOpen: boolean, options?: LightboxCloseOptions) => {
		if (!nextOpen && revealWait) return
		revealWait?.abort()
		revealWait = null
		if (nextOpen || !untrack(open) || resolveCloseTriggerElement()) {
			setOpenNow(nextOpen, options)
			return
		}
		const controller = new AbortController()
		const reveal = resolveScrollTriggerOption(
			props.scrollTriggerIntoView ?? null,
			'onClose',
		)?.reveal
		const request = reveal
			? requestReveal(reveal, 'onClose', controller.signal)
			: null
		if (!request || !willUseViewTransition()) {
			setOpenNow(false, options)
			return
		}
		revealWait = controller
		const finish = () => {
			if (controller.signal.aborted) return
			revealWait = null
			setOpenNow(false, options)
		}
		const wait = () =>
			waitForStableTrigger(
				resolveCloseTriggerElement,
				controller.signal,
				finish,
			)
		if (request.wait) request.wait.then(wait, wait)
		else wait()
	}

	// A controlled `open` changed by the app (not by setOpen): mount or unmount
	// without the morph, as ramka does.
	createEffect(
		() => open(),
		(next) => {
			if (next === lastInternalOpen) return
			lastInternalOpen = next
			if (next) {
				openingTriggerElementRef.current = null
				openingTriggerImageRef.current = null
				setMounted(true)
				lockScroll()
				return
			}
			const gen = ++closeGenRef.current
			notifyBeforeClose()
			runAfterAnimations(dialogElementRef.current, gen, closeGenRef, () => {
				setMounted(false)
				unlockScroll()
			})
		},
	)

	onSettled(() => {
		if (mounted() && !preparing()) lockScroll()
		const cancelWarmUp =
			viewTransitionProp() !== false &&
			supportsViewTransitions() &&
			!isLowEndDevice()
				? scheduleWarmUp(ensureVtStructuralStyles)
				: undefined
		return () => {
			// An open still preparing (decode wait, onBeforeOpen) must not reveal
			// and re-lock the page after the root is gone: the morph checks the
			// generation before each commit.
			closeGenRef.current += 1
			beforeOpenAbortRef.current?.abort()
			cancelWarmUp?.()
			unlockScroll()
			revealWait?.abort()
			openRevealAbort?.abort()
		}
	})

	// ── Opening from a trigger ───────────────────────────────────────────────
	// An open by itemId whose item has not registered yet (the viewer mounts
	// on open): items render inactive until it resolves.
	let pendingOpenItemId: string | null = null
	const [resolvingOpen, setResolvingOpen] = createSignal(false)
	const resolveOpenIndex = (index: number) => {
		openingTriggerIndexRef.current = index
		setActiveIndex(index, 'trigger')
		setResolvingOpen(false)
	}

	const openFromTrigger = (reg: LightboxTriggerRegistration) => {
		openingTriggerElementRef.current = reg.element
		openingTriggerImageRef.current = reg.image
		pendingOpenItemId = null
		const index = indexOfItemId(reg.itemId)
		if (index !== undefined) {
			openingTriggerIndexRef.current = index
			setActiveIndex(index, 'trigger')
			setResolvingOpen(false)
		} else {
			pendingOpenItemId = reg.itemId
			setResolvingOpen(true)
		}
		setOpen(true)
	}

	const syncTrigger = (reg: LightboxTriggerRegistration) => {
		if (reg.element) {
			if (reg.morphElement)
				triggerMorphElementsRef.current.set(reg.element, reg.morphElement)
			else triggerMorphElementsRef.current.delete(reg.element)
		}
		const add = (
			map: Map<string, LightboxTriggerRegistration[]>,
			itemId: string,
		) => {
			const regs = map.get(itemId)
			if (!regs) map.set(itemId, [reg])
			else if (!regs.includes(reg)) regs.push(reg)
		}
		add(keyedTriggers, reg.itemId)
		reg.overflowItemIds?.forEach((itemId) => add(overflowTriggers, itemId))
	}
	const unsyncTrigger = (reg: LightboxTriggerRegistration) => {
		if (reg.element) triggerMorphElementsRef.current.delete(reg.element)
		const remove = (
			map: Map<string, LightboxTriggerRegistration[]>,
			itemId: string,
		) => {
			const regs = map.get(itemId)
			if (!regs) return
			const at = regs.indexOf(reg)
			if (at >= 0) regs.splice(at, 1)
			if (regs.length === 0) map.delete(itemId)
		}
		remove(keyedTriggers, reg.itemId)
		reg.overflowItemIds?.forEach((itemId) => remove(overflowTriggers, itemId))
	}
	const [triggerVersion, bumpTriggers] = createSignal(0, { equals: false })
	const registerTrigger = (reg: LightboxTriggerRegistration) => {
		syncTrigger(reg)
		bumpTriggers(0)
		return () => {
			unsyncTrigger(reg)
			bumpTriggers(0)
		}
	}
	const morphTargetElement = createMemo(() => {
		triggerVersion()
		registryVersion()
		activeIndex()
		morphTo()
		itemCount()
		return open() ? resolveCloseTriggerElement() : null
	})

	const registerItemId = (itemId: string, index: number) => {
		itemIndexById.set(itemId, index)
		itemIdByIndex.set(index, itemId)
		if (pendingOpenItemId === itemId) {
			pendingOpenItemId = null
			resolveOpenIndex(index)
		} else if (itemId === peekActiveItemId() && peekActiveIndex() !== index)
			setPosition({ index, itemId })
		bumpRegistry(0)
		return () => {
			if (itemIndexById.get(itemId) === index) itemIndexById.delete(itemId)
			if (itemIdByIndex.get(index) === itemId) itemIdByIndex.delete(index)
			bumpRegistry(0)
		}
	}

	const context: LightboxContextValue = {
		open,
		mounted,
		preparing,
		activeIndex,
		activeItemId,
		resolvingOpen,
		direction,
		dir,
		dirAttribute: () => props.dir,
		itemCount,
		loop,
		hasTablist,
		viewTransition: () => viewTransitionProp() !== false,
		transitionPreset: viewTransitionProp,
		morphTo,
		captionAt,
		activeZoom,
		registryVersion,
		indexOfItemId,
		openingElement: () => openingTriggerElementRef.current,
		morphTargetElement,

		setOpen,
		setActiveIndex,
		navigate,
		openFromTrigger,
		registerItem,
		registerItemId,
		registerTrigger,
		touchTrigger: syncTrigger,
		registerTablist,
		registerCaption,
		subscribeOpenComplete,
		triggerAt,
		publishActiveZoom,

		baseId,
		openTransitionPendingRef,
		navigationLockedRef,
		dialogElementRef,
		stageElementRef,
		backdropElementRef,
		activeItemElementRef,
		itemMorphElementsRef,
		destinationMorphElementRef,
		openingTriggerIndexRef,
		openingTriggerElementRef,
		openingTriggerImageRef,
		activeZoomRef,

		slidesViewportRef,
		slidesGeometryRef,
		subscribeSlidesViewport,
		notifySlidesViewport,
		thumbnailStripSelectRef,
	}

	onCleanup(() => {
		morph = null
	})

	return <LightboxContext value={context}>{props.children}</LightboxContext>
}
