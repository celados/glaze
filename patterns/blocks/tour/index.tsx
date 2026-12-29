import { Button } from '@celados/glaze/button'
import { IconX } from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { dialogStyle } from '@celados/glaze/stylex/dialog'
import { popoverStyle, popoverStyleList } from '@celados/glaze/stylex/popover'
import { surfaceLevel } from '@celados/glaze/stylex/surface'
import { SurfaceProvider, useSurface } from '@celados/glaze/surface'
import * as stylex from '@stylexjs/stylex'
import * as Dialog from '@ui-sdk/solid/dialog'
import * as Popover from '@ui-sdk/solid/popover'
import {
	createEffect,
	createMemo,
	createSignal,
	onSettled,
	Repeat,
} from 'solid-js'

import { tourStyles as s } from './styles'

// A guided tour as a pattern, restored from the deleted src/components/tour.tsx
// (0b602f58^) onto UI SDK. UI SDK has no tour, so each step is the UI SDK popup
// that fits it:
// - a target step is a modal Popover anchored to the step's target (placement,
//   flipping, Escape, outside press, focus in and out, inert page);
// - a dialog step (no target) is a modal Dialog, centered.
// Glaze's own code is only what UI SDK lacks: the step sequence (start, next,
// back, close, and how the tour ended), the scrim with the cut-out around the
// target and its hairline (one box whose spread shadow is the scrim, placed on
// the target every frame while a target step shows), scrolling the target into
// view, and the progress (dots and "2 of 3").

/** Where a target step's card sits against its target. */
export type TourSide = 'top' | 'right' | 'bottom' | 'left'
export type TourAlign = 'start' | 'center' | 'end'

export type TourStep = {
	/** Names the step for `start(id)` and the status details. */
	id: string
	/** The card's title; it names the card. */
	title: string
	/** The card's text. */
	description: string
	/**
	 * The element the step points at, read when the step opens. Omitted, the
	 * step is a dialog centered over the scrim. A target that cannot be seen
	 * when its step opens (missing, detached, `display: none`, `hidden`,
	 * `visibility: hidden` or no size), or stops being seen while it shows,
	 * ends the tour as `not-found`.
	 */
	target?: () => Element | null | undefined
	/** @default 'bottom' */
	side?: TourSide
	/** @default 'center' */
	align?: TourAlign
}

/**
 * Where the tour is: `idle` before it starts, `started` while a step shows,
 * then how it ended: `completed` (Finish on the last step), `skipped` (Skip on
 * the first), `dismissed` (the ✕, Escape or a press outside the card) or
 * `not-found` (a step's target was missing).
 */
export type TourStatus =
	| 'idle'
	| 'started'
	| 'completed'
	| 'skipped'
	| 'dismissed'
	| 'not-found'

/** How `start` opens the tour. */
export type TourStart = {
	/** The step to open at, by id. @default the first step */
	step?: string
	/**
	 * Where focus returns when the tour ends: pass the button that started it
	 * (`event.currentTarget`), since Safari does not focus a clicked button.
	 * @default the element focused when `start` is called
	 */
	returnFocus?: HTMLElement | null
}

export type TourOptions = {
	steps: TourStep[]
	/** Called on every status change, with the step that was showing. */
	onStatusChange?: (status: TourStatus, details: { stepId?: string }) => void
}

/** A tour's state and its moves; pass it to `<Tour tour={...} />`. */
export type TourController = {
	readonly steps: TourStep[]
	/** The showing step's index, -1 while the tour is closed. */
	index: () => number
	/** The showing step, `undefined` while the tour is closed. */
	step: () => TourStep | undefined
	status: () => TourStatus
	/** The showing target step's target, `undefined` otherwise. */
	target: () => Element | undefined
	/** Where focus returns when the tour ends (`TourStart.returnFocus`). */
	opener: () => HTMLElement | null
	/**
	 * Whether a step shows, as of the last move (not reactive: read it in a
	 * handler right after a move, before the signals flush).
	 */
	isOpen: () => boolean
	/**
	 * Opens the tour at `options.step` (or the first step). When the tour ends,
	 * focus returns to `options.returnFocus`, else to the element focused now.
	 */
	start: (options?: TourStart) => void
	/** The next step; on the last step it completes the tour. */
	next: () => void
	/** The previous step. */
	prev: () => void
	/** Ends the tour with `status`. @default 'dismissed' */
	close: (status?: Exclude<TourStatus, 'idle' | 'started'>) => void
}

// Zag's spotlight offset: the cut-out and the card's anchor stand 10px off the
// target on every side.
const PAD = 10

const fullyVisible = (rect: DOMRect) =>
	rect.top >= 0 &&
	rect.left >= 0 &&
	rect.bottom <= window.innerHeight &&
	rect.right <= window.innerWidth

/**
 * Whether the target draws a box: in the page, not `display: none` (itself or
 * an ancestor, `hidden` included), not `visibility: hidden`, and not 0×0. A
 * step whose target fails this has nothing to point at.
 */
const showsUp = (element: Element) => {
	if (!element.isConnected) return false
	if (
		element.checkVisibility &&
		!element.checkVisibility({ visibilityProperty: true })
	)
		return false
	const rect = element.getBoundingClientRect()
	return rect.width > 0 || rect.height > 0
}

/** The tour's state: which step shows, how it ended, and the moves. */
export function createTour(options: TourOptions): TourController {
	const [index, setIndex] = createSignal(-1)
	const [status, setStatus] = createSignal<TourStatus>('idle')
	const [target, setTarget] = createSignal<Element>()
	// The plain copies are read by event handlers in the same frame as the write
	// (a signal reads its previous value until the flush).
	let current = -1
	let opener: HTMLElement | null = null
	const report = (next: TourStatus, at: number) => {
		setStatus(next)
		options.onStatusChange?.(next, { stepId: options.steps[at]?.id })
	}
	const close = (
		next: Exclude<TourStatus, 'idle' | 'started'> = 'dismissed',
	) => {
		if (current < 0) return
		const at = current
		current = -1
		setIndex(-1)
		setTarget(undefined)
		report(next, at)
	}
	const show = (at: number) => {
		const step = options.steps[at]
		if (!step) return
		if (step.target) {
			const element = step.target()
			if (!element || !showsUp(element)) {
				// Report from the step that was asked for, even from closed.
				current = at
				close('not-found')
				return
			}
			// Scrolled before the modal popup locks the page's scroll: centered
			// when the window cuts it, else just into every scroll container that
			// clips it (`nearest` leaves a target already in view where it is).
			element.scrollIntoView(
				fullyVisible(element.getBoundingClientRect())
					? { block: 'nearest', inline: 'nearest' }
					: { block: 'center', inline: 'nearest' },
			)
			setTarget(element)
		} else setTarget(undefined)
		const starting = current < 0
		current = at
		setIndex(at)
		if (starting) report('started', at)
	}
	return {
		steps: options.steps,
		index,
		step: () => options.steps[index()],
		status,
		target,
		opener: () => opener,
		isOpen: () => current >= 0,
		start(start = {}) {
			// A click does not focus a button in Safari, so the button is passed;
			// a start from script falls back to whatever has focus.
			if (start.returnFocus !== undefined) opener = start.returnFocus
			else if (current < 0)
				opener =
					document.activeElement instanceof HTMLElement
						? document.activeElement
						: null
			const at = start.step
				? options.steps.findIndex((step) => step.id === start.step)
				: 0
			show(Math.max(at, 0))
		},
		next() {
			if (current < 0) return
			if (current >= options.steps.length - 1) close('completed')
			else show(current + 1)
		},
		prev() {
			if (current > 0) show(current - 1)
		},
		close,
	}
}

export type TourLabels = {
	/** @default 'Next' */
	next?: string
	/** @default 'Back' */
	back?: string
	/** The first step's way out. @default 'Skip' */
	skip?: string
	/** The last step's primary action. @default 'Finish' */
	finish?: string
	/** The ✕'s accessible name. @default 'Close tour' */
	close?: string
	/** The progress text. @default `${step} of ${total}` */
	progress?: (step: number, total: number) => string
}

export type TourProps = {
	tour: TourController
	/** The visible words, for another language. */
	labels?: TourLabels
}

type CardKind = 'dialog' | 'target'

/**
 * The tour's popups and scrim. Render it once, anywhere: UI SDK puts each card
 * in the top layer, and the scrim is fixed over the window. Each step is a
 * card: title, text, a ✕, the progress and two actions (Skip or Back, and
 * Next or Finish). The page under the scrim is inert while the tour shows.
 */
export function Tour(props: TourProps) {
	const tour = () => props.tour
	// Two surface levels above where the tour is rendered, with the level-3
	// shadow (the Popover's panel).
	const level = surfaceLevel(useSurface() + 2)
	const kind = createMemo<CardKind | undefined>(() => {
		const step = tour().step()
		return step ? (step.target ? 'target' : 'dialog') : undefined
	})
	// Each card keeps the step it last showed, so a card playing its exit (the
	// dialog handing over to a target step, or the last card of a tour that
	// ended) keeps its own words until it is gone.
	const shownBy = (card: CardKind) =>
		createMemo<number>((last) =>
			kind() === card ? tour().index() : (last ?? -1),
		)
	const dialogIndex = shownBy('dialog')
	const targetIndex = shownBy('target')
	// The target card's placement follows the same rule: while it plays its exit
	// (the tour ended, or a dialog step took over) it stays on the target it
	// pointed at, instead of falling back to an empty anchor at the window's
	// corner for the length of the exit.
	const placement = createMemo<{
		target?: Element
		side: TourSide
		align: TourAlign
	}>((last) => {
		const step = tour().step()
		return kind() === 'target' && step
			? {
					target: tour().target(),
					side: step.side ?? 'bottom',
					align: step.align ?? 'center',
				}
			: (last ?? { side: 'bottom', align: 'center' })
	})
	const active = createMemo(() => tour().index() >= 0)
	// Between steps the next card takes focus itself; when the tour ends, focus
	// returns to the element that started it.
	const finalFocus = () => (tour().isOpen() ? null : tour().opener())
	const onOpenChange = (
		open: boolean,
		details: { reason: string; cancel: () => void },
	) => {
		if (open) return
		// Moves between steps close one card and open the next through `open`;
		// any other close ends the tour.
		tour().close(details.reason === 'anchor-hidden' ? 'not-found' : 'dismissed')
	}

	// The scrim is in the top layer for a session only: shown when the tour
	// starts, before the first card opens (so every card sits above it), and
	// hidden once its fade-out ends. `data-open` is set after the box renders,
	// so the fade-in has a starting value.
	let spotlight: HTMLDivElement | undefined
	createEffect(active, (isOpen) => {
		const box = spotlight
		if (!box?.showPopover) return
		if (isOpen) {
			if (!box.matches(':popover-open')) {
				box.showPopover()
				// The closed values, read before `data-open` lands.
				void getComputedStyle(box).opacity
			}
			box.toggleAttribute('data-open', true)
			return
		}
		if (!box.matches(':popover-open')) return
		box.toggleAttribute('data-open', false)
		let cancelled = false
		void Promise.allSettled(
			box.getAnimations().map((animation) => animation.finished),
		).then(() => {
			if (!cancelled && box.matches(':popover-open:not([data-open])'))
				box.hidePopover()
		})
		return () => {
			cancelled = true
		}
	})
	onSettled(() => {
		const box = spotlight
		return () => {
			if (box?.matches(':popover-open')) box.hidePopover()
		}
	})
	// The cut-out follows the target every frame while a target step shows (a
	// resize, a scroll, a layout shift); on a dialog step it sits at the
	// window's center with no size, so the shadow is the whole scrim. A target
	// that stops showing up (removed, hidden, no size) ends the tour.
	createEffect(
		() => ({ open: active(), target: tour().target() }),
		({ open, target }) => {
			if (!open || !spotlight) return
			const box = spotlight
			let frame = 0
			let last = ''
			const place = () => {
				if (target && !showsUp(target)) {
					tour().close('not-found')
					return
				}
				const rect = target?.getBoundingClientRect()
				const geometry = rect
					? [
							rect.left - PAD,
							rect.top - PAD,
							rect.width + PAD * 2,
							rect.height + PAD * 2,
						]
					: [window.innerWidth / 2, window.innerHeight / 2, 0, 0]
				const key = geometry.join()
				if (key !== last) {
					last = key
					const [x, y, w, h] = geometry
					box.style.setProperty('--tour-x', `${x}px`)
					box.style.setProperty('--tour-y', `${y}px`)
					box.style.setProperty('--tour-w', `${w}px`)
					box.style.setProperty('--tour-h', `${h}px`)
				}
				frame = requestAnimationFrame(place)
			}
			place()
			return () => cancelAnimationFrame(frame)
		},
	)
	// The card's anchor: the cut-out's rectangle, so the card keeps the same
	// 10px from the target's padded edge on every side.
	const anchor = {
		getBoundingClientRect: () => {
			const rect = placement().target?.getBoundingClientRect()
			return rect
				? new DOMRect(
						rect.left - PAD,
						rect.top - PAD,
						rect.width + PAD * 2,
						rect.height + PAD * 2,
					)
				: new DOMRect()
		},
	}

	return (
		<>
			<div
				ref={spotlight}
				popover="manual"
				aria-hidden="true"
				data-kind={kind()}
				{...stylex.props(s.spotlight)}
			/>
			<Dialog.Dialog
				open={kind() === 'dialog'}
				onOpenChange={onOpenChange}
				modal
			>
				<Dialog.DialogContent
					finalFocus={finalFocus}
					{...popoverStyle({ level }).content(s.card, s.dialogCard)}
				>
					<Card
						tour={tour()}
						index={dialogIndex()}
						labels={props.labels}
						kind="dialog"
					/>
				</Dialog.DialogContent>
			</Dialog.Dialog>
			<Popover.Popover
				open={kind() === 'target'}
				onOpenChange={onOpenChange}
				modal
			>
				<Popover.PopoverContent
					anchor={anchor}
					side={placement().side}
					align={placement().align}
					sideOffset={PAD}
					collisionPadding={8}
					finalFocus={finalFocus}
					{...popoverStyle({ level }).content(s.card)}
				>
					<Card
						tour={tour()}
						index={targetIndex()}
						labels={props.labels}
						kind="target"
					/>
				</Popover.PopoverContent>
			</Popover.Popover>
		</>
	)
}

/** One card's body, in the popup of its kind. */
function Card(props: {
	tour: TourController
	/** The step this card shows: the current one, or the last before it closed. */
	index: number
	labels?: TourLabels
	kind: CardKind
}) {
	// The card's own surface level, two above where the tour is rendered: what
	// raised parts inside resolve against.
	const level = surfaceLevel(useSurface() + 2)
	const list = popoverStyleList()
	const total = () => props.tour.steps.length
	const at = () => Math.max(props.index, 0)
	const step = () => props.tour.steps[props.index]
	const first = () => at() === 0
	const last = () => at() === total() - 1
	const progress = () =>
		(props.labels?.progress ?? ((n: number, of: number) => `${n} of ${of}`))(
			at() + 1,
			total(),
		)
	const closeLabel = () => props.labels?.close ?? 'Close tour'
	const close = dialogStyle().close(s.close)
	const glyph = dialogStyle().closeGlyph()
	const title = popoverStyle().title(s.title)
	const description = popoverStyle().description()
	return (
		<ScrollArea styles={list.scroll}>
			<ScrollAreaViewport styles={list.viewport}>
				<ScrollAreaContent styles={list.body}>
					<SurfaceProvider value={level}>
						{props.kind === 'dialog' ? (
							<>
								<Dialog.DialogClose aria-label={closeLabel()} {...close}>
									<IconX aria-hidden="true" {...glyph} />
								</Dialog.DialogClose>
								<Dialog.DialogTitle {...title}>
									{step()?.title}
								</Dialog.DialogTitle>
								<Dialog.DialogDescription {...description}>
									{step()?.description}
								</Dialog.DialogDescription>
							</>
						) : (
							<>
								<Popover.PopoverClose aria-label={closeLabel()} {...close}>
									<IconX aria-hidden="true" {...glyph} />
								</Popover.PopoverClose>
								<Popover.PopoverTitle {...title}>
									{step()?.title}
								</Popover.PopoverTitle>
								<Popover.PopoverDescription {...description}>
									{step()?.description}
								</Popover.PopoverDescription>
							</>
						)}
						<div {...stylex.props(s.control)}>
							{/* Decorative: the progress text says the same. */}
							<span aria-hidden="true" {...stylex.props(s.dots)}>
								<Repeat count={total()}>
									{(i) => (
										<span
											data-current={i === at() ? '' : undefined}
											{...stylex.props(s.dot)}
										/>
									)}
								</Repeat>
							</span>
							<p {...stylex.props(s.progressText)}>{progress()}</p>
							<div {...stylex.props(s.actions)}>
								<Button
									variant={first() ? 'ghost' : 'tertiary'}
									label={
										first()
											? (props.labels?.skip ?? 'Skip')
											: (props.labels?.back ?? 'Back')
									}
									onClick={() => {
										if (first()) props.tour.close('skipped')
										else props.tour.prev()
									}}
								/>
								<Button
									variant="primary"
									label={
										last()
											? (props.labels?.finish ?? 'Finish')
											: (props.labels?.next ?? 'Next')
									}
									onClick={() => {
										props.tour.next()
									}}
								/>
							</div>
						</div>
					</SurfaceProvider>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
		</ScrollArea>
	)
}
