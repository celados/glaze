import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { ButtonStyleOptions } from './button'
import type { StyleArg } from './compose'

import { dragSourceMarker } from '../styles/dnd-vars.stylex'
import { dndStyles as s } from '../styles/dnd.stylex'
import { buttonStyleList, type ButtonStyle } from './button'
import { toSolid } from './compose'

// The drag-and-drop visuals: ordered StyleX styles and their style functions.
// Glaze only draws. Which element is
// draggable, where the pointer is, what a drop means: all of that belongs to
// UI SDK's drag-and-drop behaviors (createReorder, createTreeReorder,
// createTransfer, bindDrag); skills/glaze/references/drag-and-drop.md maps
// their state to these functions.

export type DropEdge = 'top' | 'bottom' | 'left' | 'right'
/** A length: a number is pixels, a string any CSS length (`'0.5rem'`, a token). */
export type DndLength = number | string

export type DropTone = 'default' | 'blocked'

export type DropIndicatorOptions = {
	/** The item edge the drop lands on. */
	edge: DropEdge
	/**
	 * The space between this item and its sibling; the line is drawn in the
	 * middle of it. Default 0 (items that touch).
	 */
	gap?: DndLength
	/** Inline offset of the line's start, e.g. a tree level × its indent. */
	indent?: DndLength
	/**
	 * The ring at the leading end. `bleed` (default) centers it on the item's
	 * edge, 4px outside it; `inset` keeps it inside, for items whose container
	 * clips (a scroll area); `none` draws the bare line.
	 */
	terminal?: 'bleed' | 'inset' | 'none'
	/** `blocked`: the drop is recognized but not allowed (warning color). */
	tone?: DropTone
}

export type DropOutlineOptions = {
	/** Inline offset of the outline's start (a tree level × its indent). */
	indent?: DndLength
	tone?: DropTone
}

export type DropTargetState = 'idle' | 'over' | 'group'
export type DropTargetOptions = {
	/**
	 * `over`: a drag that this area accepts is over it (the selected
	 * hover tint). `group`: the innermost level of a nested structure being
	 * dragged into (tint plus outline). `idle`: at rest.
	 */
	state?: DropTargetState
}

export type DragSourceOptions = {
	/** The item is being dragged: it stays in place, dimmed to 40%. */
	dragging?: boolean
	/**
	 * The grab cursor on the draggable part. `true` when dragging is the primary
	 * action; `'delayed'` shows it only after an 800ms hover, for entities whose
	 * primary action is something else (a nav row).
	 */
	grab?: boolean | 'delayed'
}

export type DragPreviewOptions = {
	/**
	 * `item` (default): a compact one-line label, max 280px wide (larger native
	 * previews turn nearly transparent on Windows). `card`: a lifted card on the
	 * shadow ladder; size it to the source's rect.
	 */
	kind?: 'item' | 'card'
}

export type DragHandleOptions = Pick<
	ButtonStyleOptions,
	'size' | 'shape' | 'active'
> & {
	/**
	 * `always` (default) when dragging is the entity's primary action; `hover`
	 * reveals the handle while the `dragSource()` element is hovered or holds
	 * focus (always shown on devices without hover).
	 */
	reveal?: 'always' | 'hover'
}

const px = (value: DndLength | undefined) =>
	value === undefined ? '0px' : typeof value === 'number' ? `${value}px` : value

const orientation = (edge: DropEdge) =>
	edge === 'top' || edge === 'bottom' ? 'horizontal' : 'vertical'

const lineStart = {
	horizontal: {
		bleed: s.horizontalBleed,
		inset: s.horizontalInset,
		none: s.horizontalBare,
	},
	vertical: {
		bleed: s.verticalBleed,
		inset: s.verticalInset,
		none: s.verticalBare,
	},
} as const

const tones = { default: s.toneDefault, blocked: s.toneBlocked } as const

function dropIndicatorStyleList(
	options: DropIndicatorOptions,
	extra: readonly StyleArg[] = [],
): StyleXStyles[] {
	const axis = orientation(options.edge)
	const terminal = options.terminal ?? 'bleed'
	return [
		s.line,
		s[axis],
		lineStart[axis][terminal],
		terminal === 'none' ? s.noTerminal : null,
		s[options.edge],
		tones[options.tone ?? 'default'],
		s.geometry(px(options.gap), px(options.indent)),
		...extra,
	] as StyleXStyles[]
}

function dropOutlineStyleList(
	options: DropOutlineOptions = {},
	extra: readonly StyleArg[] = [],
): StyleXStyles[] {
	return [
		s.outline,
		tones[options.tone ?? 'default'],
		s.geometry('0px', px(options.indent)),
		...extra,
	] as StyleXStyles[]
}

function dropTargetStyleList(
	options: DropTargetOptions = {},
	extra: readonly StyleArg[] = [],
): StyleXStyles[] {
	const state = options.state ?? 'idle'
	return [
		...extra,
		s.target,
		state === 'over' ? s.targetOver : null,
		state === 'group' ? s.targetGroup : null,
	] as StyleXStyles[]
}

function dragSourceStyleList(
	options: DragSourceOptions = {},
	extra: readonly StyleArg[] = [],
): StyleXStyles[] {
	return [
		dragSourceMarker,
		...extra,
		options.grab === true ? s.sourceGrab : null,
		options.grab === 'delayed' ? s.sourceGrabDelayed : null,
		options.dragging ? s.sourceDragging : null,
	] as StyleXStyles[]
}

function dragPreviewStyleList(
	options: DragPreviewOptions = {},
	extra: readonly StyleArg[] = [],
): StyleXStyles[] {
	return [
		s.preview,
		options.kind === 'card' ? s.previewCard : s.previewItem,
		...extra,
	] as StyleXStyles[]
}

function dragHandleStyleList(
	options: DragHandleOptions = {},
	extra: readonly ButtonStyle[] = [],
): StyleXStyles[] {
	return [
		...buttonStyleList({
			variant: 'ghost',
			iconOnly: true,
			size: options.size ?? 'compact',
			shape: options.shape,
			active: options.active,
		}).root,
		s.handle,
		options.reveal === 'hover' ? s.handleReveal : null,
		...extra,
	] as StyleXStyles[]
}

/**
 * The ordered StyleX styles of each drag-and-drop visual, one function per part
 * since each takes its own options (`dndStyleList.dropIndicator({ edge })`),
 * for composing a look with another on one element. The style functions below
 * are these lists through `stylex.props`, the app's styles last.
 */
export const dndStyleList = {
	dropIndicator: dropIndicatorStyleList,
	dropOutline: dropOutlineStyleList,
	dropTarget: dropTargetStyleList,
	dragSource: dragSourceStyleList,
	dragPreview: dragPreviewStyleList,
	dragHandle: dragHandleStyleList,
} as const

/**
 * The drop indicator line with its terminal ring, for an empty element placed
 * inside a `position: relative` item: `<div {...dropIndicator({ edge, gap: 8
 * })} />`, rendered while the library reports a closest edge.
 */
export const dropIndicator = (
	options: DropIndicatorOptions,
	...styles: StyleArg[]
) => toSolid(stylex.props(dropIndicatorStyleList(options, styles)))

/**
 * The outline drawn around an item for a `combine` drop (make it a child), for
 * an empty element inside the `position: relative` item. It takes the item's
 * corner radius.
 */
export const dropOutline = (
	options?: DropOutlineOptions,
	...styles: StyleArg[]
) => toSolid(stylex.props(dropOutlineStyleList(options, styles)))

/**
 * An area that accepts drops (a column, a tree level). Your own styles go in
 * the rest arguments and compose _under_ the state, so the tint wins:
 * `dropTarget({ state: isOver ? 'over' : 'idle' }, styles.column)`. Sets
 * `position: relative` and `isolation: isolate`.
 */
export const dropTarget = (
	options?: DropTargetOptions,
	...styles: StyleArg[]
) => toSolid(stylex.props(dropTargetStyleList(options, styles)))

/**
 * A draggable item, in place: the grab cursor and, while dragging, 40% opacity.
 * Your own styles compose under the state. It also marks the item for
 * `dragHandle({ reveal: 'hover' })`. To keep separators and a drop indicator at
 * full strength, put it on an inner content element instead.
 */
export const dragSource = (
	options?: DragSourceOptions,
	...styles: StyleArg[]
) => toSolid(stylex.props(dragSourceStyleList(options, styles)))

/**
 * The custom drag preview, rendered into the container that the library's
 * native preview helper gives you (pragmatic's `setCustomNativeDragPreview`).
 */
export const dragPreview = (
	options?: DragPreviewOptions,
	...styles: StyleArg[]
) => toSolid(stylex.props(dragPreviewStyleList(options, styles)))

/**
 * The drag handle: a compact ghost `button()` square with the grab cursor. Put
 * a grip glyph in it (`buttonStyle().icon()`), an `aria-label` naming the item
 * ("Reorder Design review"), and make it the trigger of the item's move menu
 * when the item has no other actions menu.
 */
export const dragHandle = (
	options?: DragHandleOptions,
	...styles: ButtonStyle[]
) => toSolid(stylex.props(dragHandleStyleList(options, styles)))
