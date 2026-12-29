// Fluid Functionalism AskUserQuestions (registry/default/ask-user-questions.tsx):
// the DOM-level half of the card; ask-user-questions.tsx renders the markup and
// owns the answers.
//
//   [card]                       attachAskCard: the 1-9 and ⌘/⌃+Enter shortcuts
//     [height wrapper]           attachHeightMorph: springs to the content's height
//       [rows container]         attachAskRows: fluid hover, merged selected
//         [data-fluid-hover-index] backgrounds, focus ring, arrow keys
//     [footer cluster]           attachFooterPop: buttons pop and slide
//
// Everything reads state from the DOM or from option getters called at event
// time, so the component never reattaches when answers change.

import {
	attachFluidGroup,
	type FluidGroupOptions,
} from '@celados/glaze/motion/group'
import {
	prefersReducedMotion,
	resolveExit,
	resolveSpring,
} from '@celados/glaze/springs'
import { animate, type AnimationPlaybackControls } from 'motion'

import { isMacPlatform } from './ask-user-questions-answers'

// Where the pointer last was, for rows that appear under it (the next question).
let pointer: { x: number; y: number } | null = null
function rememberPointer(event: MouseEvent) {
	pointer = { x: event.clientX, y: event.clientY }
}

export type AskRowsOptions = Pick<
	FluidGroupOptions,
	| 'highlight'
	| 'selected'
	| 'ring'
	| 'hint'
	| 'onActiveChange'
	| 'onFocusChange'
> & {
	/** Index of the free-text "other" row, or -1 without one. */
	otherIndex: () => number
	rowCount: () => number
	/** Single-select: Enter / Space on a row answers it (and moves on). */
	single: () => boolean
	/** A row was answered from the keyboard (Enter, or Space on a radio). */
	choose: (index: number) => void
	canBack: () => boolean
	back: () => void
	canSkip: () => boolean
	skip: () => void
	/**
	 * Asked once on attach: the question was reached from the keyboard, so the
	 * first row takes focus and arrows keep routing here instead of falling
	 * through to page-level navigation.
	 */
	restoreFocus?: () => boolean
}

const ROW = '[data-fluid-hover-index]'

/**
 * The rows container: the shared fluid group (hover highlight, selected
 * backgrounds merged across contiguous runs and rounded like a single row, one
 * focus ring that skips the text-field row) plus FF's own keys:
 * Up/Down/Home/End move between rows (the text field counts as a row), Left
 * goes back, Right skips, Enter answers.
 *
 * The keys are read in the capture phase, before the rows' own handlers: the
 * rows are UI SDK radios and checkboxes, whose arrow keys select as they move
 * (here a selection moves the flow on) and which skip their built-in handling
 * of a key whose default was prevented.
 */
export function attachAskRows(container: HTMLElement, options: AskRowsOptions) {
	const group = attachFluidGroup(container, {
		selection: 'multiple',
		radius: 'bg',
		keyboard: false,
		highlight: options.highlight,
		selected: options.selected,
		ring: options.ring,
		hint: options.hint,
		onActiveChange: options.onActiveChange,
		onFocusChange: options.onFocusChange,
		noRing: (index) => index === options.otherIndex(),
	})
	const textarea = () => container.querySelector('textarea')
	const focusRow = (index: number) =>
		container
			.querySelector<HTMLElement>(`${ROW}[data-fluid-hover-index="${index}"]`)
			?.focus()
	const moveActive = (next: number) => {
		group.setActive(next)
		// The other row is a text field: focus the field so typing works.
		if (next === options.otherIndex()) textarea()?.focus()
		else focusRow(next)
	}

	const onKeyDown = (event: KeyboardEvent) => {
		// A key that ends an IME composition belongs to the input method.
		if (event.defaultPrevented || event.isComposing) return
		const target = event.target as HTMLElement
		const isTextInput =
			target.tagName === 'INPUT' ||
			target.tagName === 'TEXTAREA' ||
			target.isContentEditable
		const row = target.closest<HTMLElement>(ROW)
		if (
			!isTextInput &&
			row &&
			(event.key === 'Enter' || (event.key === ' ' && options.single())) &&
			!event.metaKey &&
			!event.ctrlKey
		) {
			// ⌘/Ctrl+Enter is the card's Continue, not a toggle of the focused row.
			event.preventDefault()
			// A held key answers once, not one question per auto-repeat.
			if (!event.repeat)
				options.choose(Number(row.getAttribute('data-fluid-hover-index')))
			return
		}
		// In the field, ←/→ and Home/End move the caret natively; ↑/↓ leave it only
		// at the very start / end, so a multi-line draft stays editable.
		if (isTextInput && event.key !== 'ArrowDown' && event.key !== 'ArrowUp')
			return
		if (
			isTextInput &&
			(event.key === 'ArrowUp' || event.key === 'ArrowDown') &&
			target.tagName === 'TEXTAREA'
		) {
			const field = target as HTMLTextAreaElement
			if (event.key === 'ArrowUp' && field.selectionStart > 0) return
			if (event.key === 'ArrowDown' && field.selectionEnd < field.value.length)
				return
		}
		if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
			event.preventDefault()
			// The page's own ←/→ navigation listens on the window.
			event.stopPropagation()
			if (event.repeat) return
			if (event.key === 'ArrowLeft') {
				if (options.canBack()) options.back()
			} else if (options.canSkip()) options.skip()
			return
		}
		const count = options.rowCount()
		if (count === 0) return
		if (
			event.key === 'ArrowDown' ||
			event.key === 'ArrowUp' ||
			event.key === 'Home' ||
			event.key === 'End'
		) {
			event.preventDefault()
			event.stopPropagation()
			let next: number
			if (event.key === 'Home') next = 0
			else if (event.key === 'End') next = count - 1
			else {
				const base = isTextInput ? options.otherIndex() : (group.active ?? -1)
				next = event.key === 'ArrowDown' ? base + 1 : base - 1
				next = (next + count) % count
			}
			moveActive(next)
		}
	}
	container.addEventListener('keydown', onKeyDown, true)

	if (options.restoreFocus?.()) focusRow(0)

	// The rows of the next question appear under a resting pointer: the browser
	// lights `:hover` there, but sends no move event for the highlight to follow.
	let settle = 0
	const lightUnderPointer = (frames: number) => {
		settle = requestAnimationFrame(() => {
			if (pointer && container.matches(':hover')) group.pointAt(pointer)
			else if (frames > 1) lightUnderPointer(frames - 1)
		})
	}
	lightUnderPointer(6)

	return {
		/** Indices of the selected rows (the "other" row counts once it has text). */
		setSelection: (indices: readonly number[]) =>
			group.setSelection({ mode: 'multiple', indices }),
		setHint: (index: number | null) => group.setHint(index),
		/** The ring is showing: focus came from the keyboard, inside the rows. */
		get keyboardFocused() {
			return (
				container.contains(document.activeElement) && group.focused !== null
			)
		},
		destroy() {
			cancelAnimationFrame(settle)
			container.removeEventListener('keydown', onKeyDown, true)
			group()
		},
	}
}

export type AskRows = ReturnType<typeof attachAskRows>

// Only one mounted card answers a document-level digit: the one holding focus,
// else (focus outside every card) the most recently mounted one, so stacked
// demos do not all answer the same keypress.
const mounted: HTMLElement[] = []

export type AskCardOptions = {
	/** 1-9 pressed outside a field: the option at that index. True when handled. */
	onDigit: (index: number) => boolean
	/** ⌘/⌃+Enter: commit a multi-select or free-text answer. True when it applies. */
	commit: () => boolean
}

export function attachAskCard(card: HTMLElement, options: AskCardOptions) {
	// The pointer must survive a question change, but only while a card is mounted.
	if (!mounted.length)
		document.addEventListener('mousemove', rememberPointer, {
			capture: true,
			passive: true,
		})
	mounted.push(card)
	const onDigit = (event: KeyboardEvent) => {
		if (event.metaKey || event.ctrlKey || event.altKey) return
		if (event.defaultPrevented || event.isComposing) return
		const target = event.target as HTMLElement | null
		if (!target) return
		const tag = target.tagName
		if (tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable)
			return
		if (!card.contains(target)) {
			if (mounted.some((el) => el !== card && el.contains(target))) return
			// A focused element that wraps cards (a docs preview frame) narrows the
			// pick to the cards inside it; <body> wraps them all.
			const wrapped = mounted.filter((el) => target.contains(el))
			const pool = wrapped.length > 0 ? wrapped : mounted
			if (pool[pool.length - 1] !== card) return
		}
		if (event.key < '1' || event.key > '9' || event.key.length !== 1) return
		// A held digit answers once: the auto-repeats are swallowed, not passed on
		// to the next question.
		if (event.repeat) {
			event.preventDefault()
			return
		}
		if (options.onDigit(Number.parseInt(event.key, 10) - 1))
			event.preventDefault()
	}
	// Wherever focus sits inside this card; scoped to it, so stacked cards do not
	// all commit at once. A field that already took the shortcut (the free-text
	// Textarea's own submit) prevented it.
	const onEnter = (event: KeyboardEvent) => {
		if (event.key !== 'Enter' || event.defaultPrevented) return
		// Enter that ends an IME composition belongs to the input method.
		if (event.isComposing) return
		if (!(isMacPlatform() ? event.metaKey : event.ctrlKey)) return
		// A held shortcut commits once; a focused button or row must not also
		// activate.
		if (event.repeat) {
			event.preventDefault()
			return
		}
		if (options.commit()) event.preventDefault()
	}
	document.addEventListener('keydown', onDigit)
	card.addEventListener('keydown', onEnter)
	return () => {
		document.removeEventListener('keydown', onDigit)
		card.removeEventListener('keydown', onEnter)
		const at = mounted.indexOf(card)
		if (at !== -1) mounted.splice(at, 1)
		if (!mounted.length) {
			document.removeEventListener('mousemove', rememberPointer, true)
			pointer = null
		}
	}
}

/**
 * The question region's real height springs to the content's measured height
 * (`slow` tier), so the card border and the footer below reflow with it frame
 * by frame. The first measure is written without animating.
 */
export function attachHeightMorph(wrapper: HTMLElement, content: HTMLElement) {
	let target: number | undefined
	let running: AnimationPlaybackControls | undefined
	const measure = () => {
		const next = content.offsetHeight
		// Not laid out (a hidden tab): wait for the next report.
		if (next === 0 && target === undefined) return
		if (target === undefined || prefersReducedMotion()) {
			wrapper.style.height = `${next}px`
			target = next
			return
		}
		if (next === target) return
		target = next
		running?.stop()
		const current = Number.parseFloat(getComputedStyle(wrapper).height)
		running = animate(
			wrapper,
			{ height: [current, next] },
			resolveSpring(wrapper, 'slow'),
		)
	}
	measure()
	const observer = new ResizeObserver(measure)
	observer.observe(content)
	return () => {
		observer.disconnect()
		running?.stop()
	}
}

/**
 * Reports whether a textarea shows more than one line (explicit newlines or
 * wrapping), judged against its measured line height so it stays right at
 * large browser font sizes. UI SDK's Textarea `autoResize` sets the height;
 * this only watches it.
 */
export function attachMultiline(
	textarea: HTMLTextAreaElement,
	onMultiline: (multiline: boolean) => void,
) {
	const check = () => {
		const lineHeight =
			Number.parseFloat(getComputedStyle(textarea).lineHeight) || 18
		onMultiline(textarea.scrollHeight > lineHeight * 1.5)
	}
	check()
	const observer = new ResizeObserver(check)
	observer.observe(textarea)
	textarea.addEventListener('input', check)
	return () => {
		observer.disconnect()
		textarea.removeEventListener('input', check)
	}
}

/** A validation message fades in from 2px above, on the `fast` tier. */
export function attachAskNotice(element: HTMLElement) {
	const spring = resolveSpring(element, 'fast')
	const controls = animate(
		element,
		prefersReducedMotion()
			? { opacity: [0, 1] }
			: { opacity: [0, 1], y: [-2, 0] },
		{ ...spring, opacity: { duration: 0.12 } },
	)
	return () => controls.stop()
}

// --- footer and chip pop (FF AnimatePresence mode="popLayout") -------------

type Box = { x: number; y: number; width: number; height: number }
type Entry = {
	element: HTMLElement
	layout: Box
	/** Current visual offset of an in-flight layout move. */
	offset: { x: number; y: number }
	move?: AnimationPlaybackControls
	pop?: AnimationPlaybackControls
}

const POP = '[data-fluid-chip]'

export type PopOptions = {
	/** Scale of the hidden pose. */
	scale: number
	/** Duration (s) of the opacity tween that rides the spring. */
	fade: number
	/**
	 * What carries a leaving item: the tier's exit tween (default), or the enter
	 * spring again (framer's `exit` inherits the component's `transition`).
	 */
	exit?: 'tween' | 'spring'
}

/**
 * Children marked `data-fluid-chip="<key>"` pop in and out on the `fast` tier
 * (from `scale`, opacity over `fade`) and slide into their new slots, as FF's
 * `AnimatePresence mode="popLayout"` with `layout="position"`: a leaving child
 * is taken out of the flow at once, pinned where it was, inert, and removed
 * when its exit finishes. The first children show as they are.
 */
export function attachPop(row: HTMLElement, options: PopOptions) {
	const withFade = <T extends object>(transition: T) => ({
		...transition,
		opacity: { duration: options.fade },
	})
	const entries = new Map<string, Entry>()
	const exiting = new Set<{
		element: HTMLElement
		controls: AnimationPlaybackControls
	}>()
	let initial = true

	const box = (element: HTMLElement): Box => ({
		x: element.offsetLeft,
		y: element.offsetTop,
		width: element.offsetWidth,
		height: element.offsetHeight,
	})
	const keyOf = (element: HTMLElement) => element.dataset.fluidChip!
	const present = () =>
		[...row.querySelectorAll<HTMLElement>(`:scope > ${POP}`)].filter(
			(element) => !element.hasAttribute('data-fluid-chip-exiting'),
		)
	const place = (entry: Entry) => {
		entry.element.style.translate = `${entry.offset.x}px ${entry.offset.y}px`
	}

	const move = (entry: Entry, next: Box) => {
		const dx = entry.layout.x + entry.offset.x - next.x
		const dy = entry.layout.y + entry.offset.y - next.y
		entry.layout = next
		if (!dx && !dy) return
		entry.move?.stop()
		const from = { x: dx, y: dy }
		entry.offset = { ...from }
		place(entry)
		if (prefersReducedMotion()) {
			entry.offset = { x: 0, y: 0 }
			place(entry)
			return
		}
		const controls = animate(0, 1, {
			...resolveSpring(row, 'fast'),
			onUpdate: (progress) => {
				entry.offset = {
					x: from.x * (1 - progress),
					y: from.y * (1 - progress),
				}
				place(entry)
			},
		})
		entry.move = controls
		void controls.finished.then(() => {
			if (entry.move !== controls) return
			entry.move = undefined
			entry.offset = { x: 0, y: 0 }
			entry.element.style.translate = ''
		})
	}

	const enter = (element: HTMLElement) => {
		const entry: Entry = {
			element,
			layout: box(element),
			offset: { x: 0, y: 0 },
		}
		entries.set(keyOf(element), entry)
		if (initial) return
		element.style.opacity = '0'
		element.style.transform = `scale(${options.scale})`
		const spring = withFade(resolveSpring(row, 'fast'))
		entry.pop = animate(
			element,
			{ opacity: [0, 1], scale: [options.scale, 1] },
			prefersReducedMotion() ? { ...spring, scale: { duration: 0 } } : spring,
		)
	}

	const leave = (key: string, entry: Entry) => {
		entries.delete(key)
		entry.move?.stop()
		entry.pop?.stop()
		const element = entry.element
		if (prefersReducedMotion()) return
		// popLayout: out of the flow at once, pinned where it was, inert. The node
		// Solid removed is a snapshot now; its owner is gone.
		element.setAttribute('data-fluid-chip-exiting', '')
		element.setAttribute('aria-hidden', 'true')
		element.inert = true
		Object.assign(element.style, {
			position: 'absolute',
			left: `${entry.layout.x}px`,
			top: `${entry.layout.y}px`,
			width: `${entry.layout.width}px`,
			height: `${entry.layout.height}px`,
			margin: '0',
			pointerEvents: 'none',
			translate: `${entry.offset.x}px ${entry.offset.y}px`,
		})
		row.appendChild(element)
		const exit =
			options.exit === 'spring'
				? withFade(resolveSpring(row, 'fast'))
				: resolveExit(row, 'fast')
		const controls = animate(
			element,
			{ opacity: 0, scale: options.scale },
			exit,
		)
		const record = { element, controls }
		exiting.add(record)
		void controls.finished.then(() => {
			if (!exiting.delete(record)) return
			element.remove()
		})
	}

	const reconcile = () => {
		const now = present()
		const keys = new Set(now.map(keyOf))
		for (const [key, entry] of entries)
			if (!keys.has(key) || !now.includes(entry.element)) leave(key, entry)
		for (const element of now) {
			const entry = entries.get(keyOf(element))
			if (!entry || entry.element !== element) enter(element)
			else move(entry, box(element))
		}
	}

	// Removed children are gone from the DOM when the observer runs; their
	// elements are still referenced by their entries, so `leave` re-attaches them.
	const observer = new MutationObserver((records) => {
		if (
			records.every((record) =>
				[...record.addedNodes, ...record.removedNodes].every(
					(node) =>
						node instanceof HTMLElement &&
						node.hasAttribute('data-fluid-chip-exiting'),
				),
			)
		)
			return
		reconcile()
	})
	observer.observe(row, { childList: true })

	for (const element of present()) enter(element)
	initial = false

	return () => {
		observer.disconnect()
		for (const entry of entries.values()) {
			entry.move?.stop()
			entry.pop?.stop()
		}
		for (const record of exiting) {
			record.controls.stop()
			record.element.remove()
		}
		exiting.clear()
		entries.clear()
	}
}
