import type { JSX } from '@solidjs/web'

import * as Sdk from '@ui-sdk/solid/slider'
import {
	createMemo,
	createSignal,
	For,
	omit,
	onCleanup,
	Show,
	untrack,
} from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { SliderStyleOptions } from '../stylex/slider'

import {
	createSliderPointer,
	nearestIndex,
	snapValue,
} from '../motion/fluid/slider'
import { withStyleX } from '../stylex/compose'
import { sliderStepAt, sliderStyle } from '../stylex/slider'

type SliderValue = number | number[]

export type { SliderValuePosition } from '../stylex/slider'

type SliderOwn = {
	/**
	 * Visible label, and the thumb's accessible name. The `track` look shows it
	 * before the value ("Volume: 40"), the rows inside the row. In a range it
	 * names the slider, and each thumb is named "<label> minimum" / "<label>
	 * maximum" (with more thumbs, "<label> 1", "<label> 2", …) unless
	 * `thumbLabels` says otherwise. Without it, name the thumb with `aria-label`
	 * on the slider, or put the slider in UI SDK's `Field` with a `FieldLabel`
	 * (`@ui-sdk/solid/field`).
	 */
	label?: string
	/**
	 * Accessible names of the thumbs, one per value. Wins over the names `label`
	 * derives.
	 */
	thumbLabels?: string[]
	/** Shows the formatted value (`track` look). Default `true`. */
	showValue?: boolean
	/**
	 * Where the `track` look shows the value: `left` (default) or `right` of the
	 * track, `top` or `bottom` of it, or `tooltip`, a bubble over each thumb
	 * while the slider is hovered or pressed. At a side, above or below, a click
	 * on the value edits it as a number (Enter or leaving the field commits it,
	 * clamped and snapped; Escape cancels).
	 */
	valuePosition?: SliderStyleOptions['valuePosition']
	/**
	 * The look. `track`: FF's compact design, a knob per value on a pill, for one
	 * value, a range, a value list or a vertical slider. `pips` and `scrubber`:
	 * FF's default-density row, a 32px box the fill floods up to a handle line,
	 * with the label and value inside; `pips` adds a dot per step. The rows draw
	 * one horizontal value: a range or a vertical slider is always `track`.
	 *
	 * Default: `track` when the slider uses anything only the `track` look draws
	 * (a range, `steps`, `showSteps`, `showValue`, `valuePosition`,
	 * `trackStyles`, `hideFill`, `thumbColor`, `thumbBorderColor`, vertical) or
	 * `size="compact"`; `pips` otherwise.
	 */
	variant?: 'track' | 'pips' | 'scrubber'
	/**
	 * A list of the values the slider takes, any finite numbers (`[0, 0.1, 0.25,
	 * 1 / 3, 1]`); sorted and deduplicated, two or more. Each sits at its numeric
	 * place between the first and the last, which are `min` and `max` (those
	 * props and `step` are ignored). A press or drag selects the entry nearest
	 * the pointer; arrow keys go to the neighbouring entry, Page Up / Page Down
	 * and Shift with an arrow by `largeStep` entries (default 10), Home and End
	 * to the ends; `minStepsBetweenThumbs` counts entries. The value, both
	 * callbacks, the form value and `aria-valuetext` carry the entry itself;
	 * `aria-valuenow` is the thumb's native range input, which holds 15
	 * significant digits. A `value` that is not an entry shows at its place; the
	 * next interaction moves to an entry.
	 */
	steps?: number[]
	/** A dot per step (or per `steps` entry) on the `track` look. */
	showSteps?: boolean
	/**
	 * `compact` picks the `track` look when `variant` is not set. It also pins
	 * this slider to that density step.
	 */
	size?: SliderStyleOptions['size']
	/**
	 * The accent: a status (`'danger'`, `'success'`, `'warning'`, `'info'`),
	 * `'gray'` (ink) or an imported brand bundle; it colors the focus ring.
	 * The fill stays FF's neutral whatever the color (a selection, never the
	 * brand). Omitted, it follows the region's brand. See `Color`.
	 */
	color?: SliderStyleOptions['color']
	/**
	 * The ink for the value: the `track` look's fill, the rows' handle line.
	 * FF's soft fill reads about 1.2:1 against the rail; the ink clears 3:1.
	 */
	highContrast?: boolean
	/** Draws no fill: the track itself carries the meaning (a color rail). */
	hideFill?: boolean
	/** The knob's color on the `track` look (a CSS color). */
	thumbColor?: string
	/** A 1px edge around the knob on the `track` look (a CSS color). */
	thumbBorderColor?: string
	/**
	 * StyleX overrides for the visible shape (the pill, or the row), composed
	 * after Glaze's: a gradient rail, for one.
	 */
	trackStyles?: StyleArg
	/**
	 * StyleX overrides for the slider (the root group), composed after Glaze's. A
	 * dynamic style's inline values land beside the app's `style`.
	 */
	styles?: StyleArg
}

/**
 * UI SDK's `Slider` props verbatim (docs: `@ui-sdk/solid`
 * `components/slider.md`): `value` / `defaultValue` (a number for one thumb, an
 * array for a range), `onValueChange(value, details)`, `onValueCommit(value,
 * details)`, `min`, `max`, `step`, `largeStep`, `minStepsBetweenThumbs`,
 * `orientation`, `disabled`, `readOnly`, `required`, `name`, `form`, `format`
 * (what the value shows and what screen readers hear), `locale`, `controller`,
 * `render`, and the group `<div>`'s own attributes and handlers, which land on
 * the slider. Glaze adds the label, the look and its styling props.
 *
 * Handlers: `onKeyDown`, `onKeyUp` and `onPointerDown` are the events UI SDK
 * acts on (a key on a thumb, the commit when a key comes up, a press on the
 * control). Glaze runs these three as capture listeners on the group, so they
 * see the event before UI SDK and Glaze do: `event.preventDefault()` cancels
 * their handling (no step, no commit, no press or drag), `event.currentTarget`
 * is the group, `event.eventPhase` is capturing, and `stopPropagation()` stops
 * the event before it reaches the thumb or the control, so UI SDK, Glaze and
 * every handler below never see it. The prop is read when the event comes, so
 * an updated handler is the one called. Every other handler (`onPointerMove`,
 * `onPointerUp`, `onClick`, `onFocusIn`, …) is an ordinary handler on the
 * group, in the bubbling phase, after UI SDK's.
 *
 * The thumb count comes from the shape of `value ?? defaultValue`: one thumb
 * per number of an array, one for a number, and one when neither is given (a
 * slider driven only by a `controller`). `children` is withheld: Glaze renders
 * the parts (docs/ui-sdk-migration/map/slider.json).
 */
export type SliderProps<Value extends number | number[] = number | number[]> =
	Omit<Parameters<typeof Sdk.Slider<Value>>[0], keyof SliderOwn | 'children'> &
		SliderOwn

const own = [
	'label',
	'thumbLabels',
	'showValue',
	'valuePosition',
	'variant',
	'steps',
	'showSteps',
	'size',
	'color',
	'highContrast',
	'hideFill',
	'thumbColor',
	'thumbBorderColor',
	'trackStyles',
	'styles',
] as const

/**
 * The app's handlers for the events UI SDK acts on and skips when canceled: a
 * key on a thumb's input (a step), a key coming up (the commit) and a press on
 * the control. Those targets sit below the group that hosts the app's
 * attributes, so Glaze runs these in the capture phase on the group, ahead of
 * UI SDK and its own handling. UI SDK does not skip a canceled move, release or
 * cancel of a drag: those stay ordinary bubbling props.
 */
const captured = {
	keydown: 'onKeyDown',
	keyup: 'onKeyUp',
	pointerdown: 'onPointerDown',
} as const

type Handler = JSX.EventHandlerUnion<HTMLElement, Event> | undefined
const call = (handler: Handler, event: Event) => {
	if (typeof handler === 'function') (handler as (e: Event) => void)(event)
	else if (Array.isArray(handler))
		(handler[0] as (data: unknown, e: Event) => void)(handler[1], event)
}

const asArray = (value: SliderValue | undefined): number[] =>
	value === undefined ? [] : Array.isArray(value) ? value : [value]

/**
 * Sorted, deduplicated finite numbers; a single entry cannot span a track, and
 * the span must be a finite number.
 */
const normalizeList = (steps: readonly number[] | undefined) => {
	if (!steps) return null
	const list = [...new Set(steps.map(Number).filter(Number.isFinite))].sort(
		(a, b) => a - b,
	)
	if (list.length < 2) return null
	return Number.isFinite(list[list.length - 1]! - list[0]!) ? list : null
}

/** The decimal places of a number as JavaScript writes it (`1e-7`: 7). */
const decimalsOf = (value: number) => {
	const [mantissa, exponent] = String(value).split('e')
	const places = (mantissa!.split('.')[1] ?? '').length
	return places - Number(exponent ?? 0)
}

/**
 * UI SDK's `step` for a value list. The entries need not share a grid of their
 * own: UI SDK only reports where a press or drag is, and Glaze turns that into
 * the entry nearest the pointer. The step is the decimal grid every entry is
 * written on (`10^-p`, `p` the most decimal places an entry has: `1e-16` for `1
 * / 3`), so the thumbs' native range inputs, which round their value to their
 * step from `min` in decimal, hold each entry as it is; and since every entry
 * is on it, a pointer nearer another entry is always off the current value and
 * is heard. When that grid has no finite number of steps across the span
 * (entries of very different magnitudes), a binary fraction of the span at most
 * a quarter of the closest gap does the pointer's part.
 */
const listStep = (list: readonly number[]) => {
	const span = list[list.length - 1]! - list[0]!
	// Parsed, not `10 ** -p`, so the step is written exactly `1e-16`.
	const decimal = Number(`1e${-Math.max(...list.map(decimalsOf))}`)
	if (decimal > 0 && Number.isFinite(span / decimal) && span / decimal < 1e300)
		return decimal
	let gap = span
	for (let i = 1; i < list.length; i++)
		gap = Math.min(gap, list[i]! - list[i - 1]!)
	const k = Math.min(40, Math.max(0, Math.ceil(Math.log2((4 * span) / gap))))
	const step = span / 2 ** k
	return step > 0 ? step : span
}

/** The first index whose entry is at least `value` (the length when none). */
const ceilIndex = (value: number, list: readonly number[]) => {
	let low = 0
	let high = list.length
	while (low < high) {
		const mid = (low + high) >> 1
		if (list[mid]! < value) low = mid + 1
		else high = mid
	}
	return low
}

/** The last index whose entry is at most `value` (-1 when none). */
const floorIndex = (value: number, list: readonly number[]) => {
	const at = ceilIndex(value, list)
	return list[at] === value ? at : at - 1
}

/**
 * The index `by` entries from `value` in `direction` (unclamped): from an
 * entry, its neighbours; from a value between two entries, the next entry that
 * way is the first.
 */
const walk = (
	value: number,
	direction: number,
	by: number,
	list: readonly number[],
) =>
	direction > 0 ? floorIndex(value, list) + by : ceilIndex(value, list) - by

/**
 * Fluid Functionalism Slider on UI SDK's Slider. UI SDK owns the value, keys,
 * pointer and touch drags, the thumbs' range inputs and the form input; Glaze
 * draws FF's two designs around them (the `track` look and the `pips` /
 * `scrubber` rows), the click-to-edit value, the hover preview, and a snap
 * layer for a non-uniform `steps` list. `Value` is inferred from `value`,
 * `defaultValue`, `onValueChange` or `controller`, as UI SDK's.
 */
export function Slider<Value extends number | number[] = number | number[]>(
	props: SliderProps<Value>,
) {
	const rest = omit(
		props,
		...own,
		...Object.values(captured),
		'class',
		'style',
		'ref',
		'onValueChange',
		'controller',
		'min',
		'max',
		'step',
		'largeStep',
	)
	// The app's controller, or Glaze's: Glaze reads the value through it and
	// sets an edited or snapped one.
	const controller =
		untrack(() => props.controller) ?? Sdk.createSliderController<Value>()
	const count = createMemo(() =>
		Math.max(1, asArray(props.value ?? props.defaultValue).length),
	)
	const indexes = createMemo(() => Array.from({ length: count() }, (_, i) => i))
	const list = createMemo(() => normalizeList(props.steps))
	const min = () => list()?.[0] ?? props.min ?? 0
	const max = () => {
		const l = list()
		return l ? l[l.length - 1]! : (props.max ?? 100)
	}
	const step = () => {
		const l = list()
		return l ? listStep(l) : (props.step ?? 1)
	}
	const fraction = (value: number) =>
		max() === min() ? 0 : (value - min()) / (max() - min())
	const vertical = () => props.orientation === 'vertical'
	const trackOnly = () =>
		count() > 1 ||
		vertical() ||
		props.size === 'compact' ||
		props.steps !== undefined ||
		props.showSteps !== undefined ||
		props.showValue !== undefined ||
		props.valuePosition !== undefined ||
		props.trackStyles !== undefined ||
		props.hideFill !== undefined ||
		props.thumbColor !== undefined ||
		props.thumbBorderColor !== undefined
	const look = createMemo(() =>
		count() > 1 || vertical()
			? 'track'
			: (props.variant ?? (trackOnly() ? 'track' : 'pips')),
	)
	const position = () => props.valuePosition ?? 'left'
	const showValue = () => props.showValue ?? true
	// What the structure depends on.
	const view = {
		get track() {
			return look() === 'track'
		},
		get pips() {
			return look() === 'pips'
		},
		get vertical() {
			return vertical()
		},
		get tips() {
			return showValue() && position() === 'tooltip'
		},
	}

	/**
	 * The format: the app's, or in list mode one that writes each entry in full
	 * (UI SDK's default takes its digits from `step`, which a list's step does
	 * not mean, and Intl takes at most 100 fraction digits): as many fraction
	 * digits as the entries have, or JavaScript's own writing for entries past
	 * what Intl writes plainly.
	 */
	const effectiveFormat = createMemo((): Sdk.NumberFormat | undefined => {
		const l = list()
		if (props.format !== undefined || !l) return props.format
		const places = Math.max(...l.map(decimalsOf))
		return places > 20 || l.some((v) => Math.abs(v) >= 1e21)
			? (value: number) => String(value)
			: { maximumFractionDigits: Math.max(0, places) }
	})
	/** Formats a value as the slider shows it (bubbles, reserved widths). */
	const formatOf = (value: number) => {
		const format = effectiveFormat()
		if (typeof format === 'function') return format(value)
		return new Intl.NumberFormat(props.locale ?? 'en', format).format(value)
	}

	// The look's options; the root adds the value as fractions from UI SDK's
	// state. Derived once, in memos: the parts read them per step dot and per
	// thumb, and a prop an app writes as a conditional expression with a call
	// (`size={auto ? undefined : size()}`) compiles to a memo created at each
	// read, which shifts the server's and the client's hydration ids apart.
	const options = createMemo((): SliderStyleOptions => ({
		look: look(),
		orientation: vertical() ? 'vertical' : 'horizontal',
		valuePosition: position(),
		range: count() > 1,
		size: props.size,
		color: props.color,
		highContrast: props.highContrast,
		thumbColor: props.thumbColor,
		thumbBorderColor: props.thumbBorderColor,
		valueChars: look() === 'track' ? undefined : formatOf(max()).length,
	}))
	const sl = createMemo(() => sliderStyle(options()))

	// Elements Glaze measures or writes (the pointer module).
	const [root, setRoot] = createSignal<HTMLElement>()
	const [surface, setSurface] = createSignal<HTMLElement>()
	const [track, setTrack] = createSignal<HTMLElement>()
	const [preview, setPreview] = createSignal<HTMLElement>()
	const [tip, setTip] = createSignal<HTMLElement>()
	const [tipText, setTipText] = createSignal<HTMLElement>()
	const values = () => asArray(controller.getValue() as SliderValue)
	const pointer = createSliderPointer({
		look,
		min,
		max,
		step,
		list,
		values,
		format: formatOf,
		thumbTips: () => view.tips,
		root,
		surface,
		preview,
		tip,
		tipText,
	})
	onCleanup(pointer.dispose)

	/**
	 * The value list (docs/ui-sdk-migration/components/slider.md, "The value
	 * list"). UI SDK has no list option, so in list mode Glaze holds the value
	 * and gives it to UI SDK as a controlled `value`, which UI SDK shows exactly
	 * where it is (its own snapping applies only to what it proposes). UI SDK
	 * gets the list's ends as `min` and `max` and `listStep` as `step`. Each
	 * change UI SDK proposes (a press, a drag, a screen reader's adjustment, a
	 * reset, a controller) is canceled and turned into an entry here; Glaze
	 * handles the thumbs' keys itself (`listKey`), since an entry need not be one
	 * UI SDK step away. The mode is fixed when the slider mounts.
	 */
	const listMode = untrack(() => props.steps !== undefined)
	const shapeOf = (out: number[]) =>
		(count() > 1 || Array.isArray(props.value ?? props.defaultValue)
			? out
			: out[0]!) as Value
	const initial = untrack(() => props.defaultValue ?? list()?.[0])
	const [held, setHeld] = createSignal<SliderValue | undefined>(initial)
	/** The value list mode shows: the app's `value`, or Glaze's own. */
	const shown = () => (props.value ?? held()) as Value
	/**
	 * What list mode gives UI SDK over the app's props: Glaze's value, and no gap
	 * in UI SDK's steps (Glaze keeps the gap in entries).
	 */
	const listProps = {
		get value() {
			return shown()
		},
		// What a form reset returns to (UI SDK leaves a controlled value with no
		// default alone): Glaze's starting value when Glaze holds the value, the
		// app's `defaultValue` when the app controls it.
		get defaultValue() {
			return (props.value === undefined ? initial : props.defaultValue) as
				| Value
				| undefined
		},
		minStepsBetweenThumbs: 0,
	}

	/**
	 * Sets a value list mode chose: the app's `onValueChange` hears it once (and
	 * may cancel it), then Glaze holds it. Returns whether it changed.
	 */
	const change = (
		out: number[],
		base: {
			reason: Sdk.SliderValueChangeReason
			event?: Event
			source: Sdk.SliderValueChangeDetails['source']
			thumb: number | null
		},
	) => {
		const current = asArray(shown())
		if (out.length === current.length && out.every((v, i) => v === current[i]))
			return false
		let canceled = false
		const details = {
			...base,
			cancel: () => {
				canceled = true
			},
			get canceled() {
				return canceled
			},
		} as Sdk.SliderValueChangeDetails
		const next = shapeOf(out)
		props.onValueChange?.(next, details)
		if (canceled) return false
		setHeld(() => next as SliderValue)
		return true
	}

	/**
	 * The entry indexes thumb `index` may take: between its neighbours,
	 * `minStepsBetweenThumbs` entries apart.
	 */
	const boundsOf = (index: number, current: number[], l: readonly number[]) => {
		const gap = Math.max(0, props.minStepsBetweenThumbs ?? 0)
		const low = index > 0 ? ceilIndex(current[index - 1]!, l) + gap : 0
		const high =
			index < current.length - 1
				? floorIndex(current[index + 1]!, l) - gap
				: l.length - 1
		return [low, high] as const
	}

	/** The pointer's place along the track as a value, or null. */
	const pointerValue = (event: Event | undefined) => {
		const el = track()
		if (!el || !event || !('clientX' in event)) return null
		const pointer = event as PointerEvent
		const box = el.getBoundingClientRect()
		if (!(box.width > 0 && box.height > 0)) return null
		let at = vertical()
			? (box.bottom - pointer.clientY) / box.height
			: (pointer.clientX - box.left) / box.width
		if (!vertical() && getComputedStyle(el).direction === 'rtl') at = 1 - at
		return min() + Math.max(0, Math.min(1, at)) * (max() - min())
	}

	/** UI SDK's proposal in list mode: canceled, and the entry it means set. */
	const proposeInList = (
		next: Value,
		details: Sdk.SliderValueChangeDetails,
	) => {
		details.cancel()
		const l = list()
		if (!l) {
			change(asArray(next as SliderValue), details)
			return
		}
		const current = asArray(shown())
		const proposed = asArray(next as SliderValue)
		if (details.thumb === null) {
			// A form reset (UI SDK proposes the value it started with) or a
			// whole value from a controller: each number's nearest entry.
			change(
				proposed.map((v) => l[nearestIndex(v, l)]!),
				details,
			)
			return
		}
		const index = details.thumb
		let to: number
		if (details.reason === 'accessibility-adjust') {
			// A screen reader's increment: the neighbouring entry that way.
			const direction = Math.sign(proposed[index]! - current[index]!)
			if (direction === 0) return
			to = walk(current[index]!, direction, 1, l)
		} else {
			// A press or a drag: the entry nearest the pointer itself, not UI
			// SDK's step (FF snaps the raw position). A controller: the nearest.
			const at =
				details.reason === 'track-press' || details.reason === 'drag'
					? pointerValue(details.event)
					: null
			to = nearestIndex(at ?? proposed[index]!, l)
		}
		const [low, high] = boundsOf(index, current, l)
		if (low > high) return
		const out = [...current]
		out[index] = l[Math.max(low, Math.min(high, to))]!
		change(out, details)
	}

	const onValueChange = (
		next: Value,
		details: Sdk.SliderValueChangeDetails,
	) => {
		if (listMode) proposeInList(next, details)
		else props.onValueChange?.(next, details)
	}

	/** The thumb a key went to (list mode), until it comes up: the commit. */
	let keyed: number | null = null
	const commitKey = (event: Event) => {
		if (keyed === null) return
		const thumb = keyed
		keyed = null
		props.onValueCommit?.(shown(), {
			reason: 'step-key',
			event,
			source: 'keyboard',
			thumb,
		} as Sdk.SliderValueCommitDetails)
	}

	/**
	 * A thumb's keys in list mode (UI SDK's map: ArrowRight and ArrowUp up, in
	 * right to left ArrowRight down; Page keys and Shift by `largeStep` entries;
	 * Home and End as far as the neighbours allow). Glaze cancels the key, so UI
	 * SDK skips it.
	 */
	const listKey = (event: KeyboardEvent) => {
		const l = list()
		const group = root()
		if (!l || !group || event.defaultPrevented || event.isComposing) return
		if (
			group.hasAttribute('data-disabled') ||
			group.hasAttribute('data-readonly')
		)
			return
		const inputs = [
			...group.querySelectorAll('[data-slot="slider-thumb"] input'),
		]
		const index = inputs.indexOf(event.target as Element)
		if (index < 0) return
		const rtl = !vertical() && getComputedStyle(group).direction === 'rtl'
		const large = Math.max(1, Math.round(props.largeStep ?? 10))
		const arrows: Record<string, number> = {
			ArrowUp: 1,
			ArrowDown: -1,
			ArrowRight: rtl ? -1 : 1,
			ArrowLeft: rtl ? 1 : -1,
		}
		const current = asArray(shown())
		const [low, high] = boundsOf(index, current, l)
		let to: number
		if (event.key in arrows)
			to = walk(
				current[index]!,
				arrows[event.key]!,
				event.shiftKey ? large : 1,
				l,
			)
		else if (event.key === 'PageUp') to = walk(current[index]!, 1, large, l)
		else if (event.key === 'PageDown') to = walk(current[index]!, -1, large, l)
		else if (event.key === 'Home') to = low
		else if (event.key === 'End') to = high
		else return
		event.preventDefault()
		if (low > high) return
		const out = [...current]
		out[index] = l[Math.max(low, Math.min(high, to))]!
		if (
			change(out, {
				reason: 'step-key',
				event,
				source: 'keyboard',
				thumb: index,
			})
		)
			keyed = index
	}

	// The click-to-edit value (`track` look): Glaze's editing state over UI SDK's
	// value, a native number field.
	const [editing, setEditing] = createSignal<number | null>(null)
	const [draft, setDraft] = createSignal('')
	// The edit in progress, read at once by the handlers: a signal's write is
	// seen after the update, and the blur a refocus causes comes before it.
	let active: number | null = null
	// An IME composition in the field: its Enter and Escape belong to it.
	let composing = false
	const stopEdit = () => {
		active = null
		composing = false
		setEditing(null)
	}
	const startEdit = (index: number, value: number) => {
		if (props.disabled || props.readOnly) return
		if (root()?.hasAttribute('data-disabled')) return
		// The raw number, not the formatted one, so "50%" is never parsed back.
		setDraft(String(value))
		active = index
		setEditing(index)
	}
	/** An edit is one interaction: one change, then its commit. */
	const commitEdit = (index: number, refocus: boolean, event?: Event) => {
		if (active !== index) return
		const parsed = Number.parseFloat(draft())
		stopEdit()
		if (!Number.isNaN(parsed)) {
			const before = values()
			const next = [...before]
			next[index] = snapValue(parsed, min(), max(), step(), list())
			const details = {
				reason: 'imperative' as const,
				event,
				source: 'keyboard' as const,
				thumb: index,
			}
			// The value set, not one read back: a signal's write is seen after
			// the update.
			const changed = listMode
				? change(next, details)
				: next.some((v, i) => v !== before[i]) &&
					controller.setValue(shapeOf(next), { reason: 'imperative', event })
			if (changed)
				props.onValueCommit?.(
					shapeOf(next),
					details as Sdk.SliderValueCommitDetails,
				)
		}
		if (refocus) controller.focus(index)
	}
	const cancelEdit = (index: number) => {
		if (active !== index) return
		stopEdit()
		controller.focus(index)
	}

	// One dot per step, or per list entry, as a fraction of the travel.
	const dots = createMemo(() => {
		if (!view.pips && !props.showSteps) return []
		const l = list()
		if (l) return l.map(fraction)
		const lo = min()
		const hi = max()
		const by = step()
		if (!(hi > lo) || !(by > 0)) return []
		const places: number[] = []
		const count = Math.round((hi - lo) / by) + 1
		for (let i = 0; i < count; i++) places.push((i * by) / (hi - lo))
		return places
	})

	// A range is a group the label names; a single thumb is named directly.
	const groupLabel = () =>
		count() > 1 &&
		props.label !== undefined &&
		props['aria-label'] === undefined
			? props.label
			: props['aria-label']
	const thumbName = (index: number) => {
		const given = props.thumbLabels?.[index]
		if (given !== undefined) return { 'aria-label': given }
		if (count() === 1)
			return props.label !== undefined
				? { 'aria-label': props.label }
				: {
						'aria-label': props['aria-label'],
						'aria-labelledby': props['aria-labelledby'],
					}
		const base = props.label
		if (count() === 2) {
			const end = index === 0 ? 'minimum' : 'maximum'
			return {
				'aria-label': base
					? `${base} ${end}`
					: end === 'minimum'
						? 'Minimum'
						: 'Maximum',
			}
		}
		return { 'aria-label': `${base ?? 'Value'} ${index + 1}` }
	}

	// The app's key and press handlers, ahead of UI SDK's (see `captured`), then
	// Glaze's own list-mode keys. One listener per type, kept so it is removed
	// with the slider (a detached group someone holds runs nothing); each reads
	// the app's prop when the event comes.
	const listeners = {
		keydown: (event: Event) => {
			call(props.onKeyDown as Handler, event)
			if (listMode) listKey(event as KeyboardEvent)
		},
		keyup: (event: Event) => {
			call(props.onKeyUp as Handler, event)
			if (!event.defaultPrevented) commitKey(event)
			else keyed = null
		},
		pointerdown: (event: Event) => call(props.onPointerDown as Handler, event),
		// A key's change commits when focus leaves before the key comes up.
		focusout: (event: Event) => commitKey(event),
	}
	let attached: HTMLElement | undefined
	const detach = () => {
		if (!attached) return
		for (const [type, listener] of Object.entries(listeners))
			attached.removeEventListener(type, listener, true)
		attached = undefined
	}
	const attach = (element: HTMLElement) => {
		setRoot(element)
		if (attached === element) return
		detach()
		attached = element
		for (const [type, listener] of Object.entries(listeners))
			element.addEventListener(type, listener, true)
	}
	onCleanup(detach)
	const refs = () => {
		const app = props.ref as unknown
		return app ? [app, attach] : attach
	}

	/** The value text of a range end, from UI SDK's joined text. */
	const textOf = (text: string, index: number) =>
		count() > 1 ? (text.split(' – ')[index] ?? text) : text

	const editor = (index: number) => (
		<span {...sl().editor()}>
			{/* Ghosts keep the width: the widest value the slider can show. */}
			<For each={[min(), max()]}>
				{(value) => (
					<span aria-hidden="true" {...sl().valueReserve()}>
						{props.label ? `${props.label}: ` : ''}
						{formatOf(value)}
					</span>
				)}
			</For>
			<span {...sl().editorRow()}>
				<Show when={props.label}>
					<span {...sl().label()}>{props.label}:</span>
				</Show>
				<input
					ref={(input) =>
						requestAnimationFrame(() => {
							input.focus()
							input.select()
						})
					}
					type="number"
					data-slot="slider-value-input"
					value={draft()}
					min={min()}
					max={max()}
					step={list() ? 'any' : step()}
					aria-label={`Edit ${
						thumbName(index)['aria-label'] ?? 'slider value'
					}`}
					onInput={(event) => setDraft(event.currentTarget.value)}
					onBlur={(event) => commitEdit(index, false, event)}
					onCompositionStart={() => {
						composing = true
					}}
					onCompositionEnd={() => {
						composing = false
					}}
					onKeyDown={(event) => {
						// Enter and Escape in an IME composition confirm or cancel
						// the composition, not the edit.
						// oxlint-disable-next-line typescript/no-deprecated -- Safari reports an IME commit as keyCode 229 after compositionend
						if (composing || event.isComposing || event.keyCode === 229) return
						if (event.key === 'Enter') {
							event.preventDefault()
							commitEdit(index, true, event)
						}
						if (event.key === 'Escape') {
							event.preventDefault()
							cancelEdit(index)
						}
					}}
					{...sl().editorInput()}
				/>
			</span>
		</span>
	)

	const valueEnd = (index: number, text: string, value: number) => (
		<Show
			when={editing() === index}
			fallback={
				<span
					data-slot="slider-value-text"
					{...sl().valueEdit()}
					onClick={() => startEdit(index, value)}
				>
					{text}
				</span>
			}
		>
			{editor(index)}
		</Show>
	)

	/**
	 * The `track` look's value: label, value, click to edit; ghosts keep its
	 * width.
	 */
	const display = () => (
		<Sdk.SliderValue {...sl().value()}>
			{(state: Sdk.SliderValueState) => {
				const numbers = asArray(state.value)
				const range = numbers.length > 1
				const ghost = (value: number) => (
					<span aria-hidden="true" {...sl().valueReserve()}>
						{props.label ? `${props.label}: ` : ''}
						{formatOf(value)}
						<Show when={range}>
							<span {...sl().separator()}>–</span>
							{formatOf(value)}
						</Show>
					</span>
				)
				return (
					<>
						{ghost(min())}
						{ghost(max())}
						<span {...sl().valueCell()}>
							<Show when={props.label !== undefined && editing() === null}>
								<span data-slot="slider-label" {...sl().label()}>
									{props.label}:{' '}
								</span>
							</Show>
							{valueEnd(0, textOf(state.text, 0), numbers[0] ?? min())}
							<Show when={range}>
								<span {...sl().separator()}>–</span>
								{valueEnd(1, textOf(state.text, 1), numbers[1] ?? max())}
							</Show>
						</span>
					</>
				)
			}}
		</Sdk.SliderValue>
	)

	const hoverTip = () => (
		<div
			ref={setTip}
			aria-hidden="true"
			data-slot="slider-tooltip"
			{...sl().tip()}
		>
			<div {...sl().tipInner()}>
				<span ref={setTipText} {...sl().bubble()} />
			</div>
		</div>
	)

	const trackBody = () => (
		<>
			<Show
				when={showValue() && (position() === 'left' || position() === 'top')}
			>
				{display()}
			</Show>
			<div
				ref={setSurface}
				{...sl().area()}
				onPointerMove={pointer.onPointerMove}
				onPointerLeave={pointer.onPointerLeave}
				onPointerUp={pointer.onPointerUp}
				onPointerCancel={pointer.onPointerCancel}
			>
				<Sdk.SliderControl
					{...sl().control()}
					onPointerDown={pointer.onPointerDown}
				>
					<div aria-hidden="true" {...sl().rail(props.trackStyles)}>
						<div
							ref={setPreview}
							data-slot="slider-preview"
							{...sl().preview()}
						/>
					</div>
					<Show when={!view.tips && !view.vertical}>{hoverTip()}</Show>
					<Show when={dots().length > 0}>
						<div aria-hidden="true" {...sl().steps()}>
							<For each={dots()}>
								{(at) => (
									<span {...sl().stepCell(sliderStepAt(at))}>
										<span data-slot="slider-step" {...sl().step()} />
									</span>
								)}
							</For>
						</div>
					</Show>
					<Sdk.SliderTrack ref={setTrack} {...sl().track()}>
						<Show when={!props.hideFill}>
							<Sdk.SliderIndicator {...sl().fill()} />
						</Show>
						<For each={indexes()}>
							{(index) => (
								<Sdk.SliderThumb
									index={index}
									{...thumbName(index)}
									{...sl().thumb()}
								>
									{(state: Sdk.SliderThumbState) =>
										view.tips ? (
											<div
												aria-hidden="true"
												data-slot="slider-tooltip"
												{...sl().thumbTip()}
											>
												<div {...sl().thumbTipInner()}>
													<span {...sl().bubble()}>
														{formatOf(state.thumbValue)}
													</span>
												</div>
											</div>
										) : null
									}
								</Sdk.SliderThumb>
							)}
						</For>
					</Sdk.SliderTrack>
				</Sdk.SliderControl>
			</div>
			<Show
				when={
					showValue() && (position() === 'right' || position() === 'bottom')
				}
			>
				{display()}
			</Show>
		</>
	)

	// The row value: FF reserves `format(max)`'s length (`valueChars`).
	const rowValue = () => <Sdk.SliderValue {...sl().value()} />

	const rowBody = () => (
		<Sdk.SliderControl
			ref={setSurface}
			{...sl().control()}
			onPointerDown={pointer.onPointerDown}
			onPointerMove={pointer.onPointerMove}
			onPointerLeave={pointer.onPointerLeave}
			onPointerUp={pointer.onPointerUp}
			onPointerCancel={pointer.onPointerCancel}
		>
			{hoverTip()}
			<div {...sl().rail(props.trackStyles)}>
				<div ref={setPreview} data-slot="slider-preview" {...sl().preview()} />
				<Show when={view.pips}>
					<div aria-hidden="true" {...sl().steps()}>
						<For each={dots()}>
							{(at) => (
								<div {...sl().stepCell(sliderStepAt(at))}>
									<div data-slot="slider-step" {...sl().step()} />
								</div>
							)}
						</For>
					</div>
					{/* Transparent copies on the background keep pips off the words. */}
					<div aria-hidden="true" {...sl().occluders()}>
						<Show when={props.label}>
							<span {...sl().occluder()}>{props.label}</span>
						</Show>
						<Sdk.SliderValue
							render={(attrs) => (
								// A copy, not a second status: no role, no live region.
								<span
									{...attrs}
									{...({
										role: undefined,
										'aria-live': undefined,
										for: undefined,
										'data-slot': undefined,
									} as Record<string, undefined>)}
								/>
							)}
							{...sl().occluderValue()}
						/>
					</div>
				</Show>
				<Sdk.SliderTrack ref={setTrack} {...sl().track()}>
					<Show when={!props.hideFill}>
						<Sdk.SliderIndicator {...sl().fill()} />
					</Show>
					<Sdk.SliderThumb index={0} {...thumbName(0)} {...sl().thumb()} />
				</Sdk.SliderTrack>
				<Show
					when={view.pips}
					fallback={
						<div {...sl().labels()}>
							<Show when={props.label}>
								<span data-slot="slider-label" {...sl().label()}>
									{props.label}
								</span>
							</Show>
							<div {...sl().spacer()} />
							{rowValue()}
						</div>
					}
				>
					<div {...sl().labels()}>
						<Show when={props.label}>
							<span data-slot="slider-label" {...sl().label()}>
								{props.label}
							</span>
						</Show>
						{rowValue()}
					</div>
				</Show>
			</div>
		</Sdk.SliderControl>
	)

	return (
		<Sdk.Slider<Value>
			{...(rest as Parameters<typeof Sdk.Slider<Value>>[0])}
			{...(listMode ? listProps : {})}
			ref={refs() as never}
			aria-label={groupLabel()}
			controller={controller}
			onValueChange={onValueChange}
			min={min()}
			max={max()}
			step={step()}
			largeStep={list() ? undefined : props.largeStep}
			format={effectiveFormat()}
			{...withStyleX((state: Sdk.SliderState) => {
				const numbers = asArray(state.value)
				const first = fraction(numbers[0] ?? min())
				const last = fraction(numbers[numbers.length - 1] ?? min())
				return sliderStyle({
					...options(),
					fraction: { first, last, atMin: numbers[0] === min() },
				}).root(props.styles)
			}, props)}
		>
			<Show when={view.track} fallback={rowBody()}>
				{trackBody()}
			</Show>
		</Sdk.Slider>
	)
}

export { createSliderController } from '@ui-sdk/solid/slider'
export type {
	SliderController,
	SliderState,
	SliderValueChangeDetails,
	SliderValueChangeReason,
	SliderValueCommitDetails,
} from '@ui-sdk/solid/slider'
