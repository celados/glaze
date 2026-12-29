import * as Sdk from '@ui-sdk/solid/waterfall'
import {
	createMemo,
	createSignal,
	For,
	omit,
	Show,
	type ComponentProps,
} from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { WaterfallStyleOptions, WaterfallTone } from '../stylex/waterfall'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import { withStyleX } from '../stylex/compose'
import { waterfallStyle } from '../stylex/waterfall'
import { IconChevronRight } from './icons'
import { motion } from './motion'

// The Fluid waterfall on UI SDK's Waterfall
// (docs/ui-sdk-migration/components/waterfall.md): spans as rows on one time
// axis, a treegrid. UI SDK owns the roles with levels and positions, the one
// tab stop, the arrow keys (rows, then cells), expansion and selection with
// their reasons, the bars' placement and labels, and the axis ticks. Glaze adds
// the look and decides the structure: a header row (the name, the data columns,
// the timeline with its ticks and marks), then a row per visible span. Only the
// rows that show render (`visibleWaterfallRows`, over the expanded state this
// component follows). Built from public layers only: `primitives/waterfall`,
// `stylex/waterfall`.

export {
	createWaterfallController,
	visibleWaterfallRows,
	type WaterfallController,
	type WaterfallData,
	type WaterfallDataItem,
	type WaterfallExpandedChangeReason,
	type WaterfallValueChangeReason,
} from '@ui-sdk/solid/waterfall'
export type { WaterfallTone } from '../stylex/waterfall'

type SizeName = NonNullable<WaterfallStyleOptions['size']>

/** An extra data column, between the name and the timeline. */
export type WaterfallColumn = {
	/** The column's header. */
	label: string
	/** The text of a span's cell in this column. */
	cell: (item: Sdk.WaterfallDataItem) => string
}

/** A moment drawn across every row, like DOMContentLoaded. */
export type WaterfallMarkData = {
	/** When it happens, in milliseconds, on the spans' clock. */
	time: number
	/** What the header shows for it. */
	label: string
}

type WaterfallOwn = {
	/** The name column's header. Default `'Name'`. */
	nameLabel?: string
	/** CSS grid track for the name column. Default `minmax(10rem, 18rem)`. */
	nameWidth?: string
	/** The timeline column's accessible name. Default `'Timeline'`. */
	timelineLabel?: string
	/** Data columns between the name and the timeline: a header and a cell text per span. */
	columns?: WaterfallColumn[]
	/** Moments drawn across every row as dashed lines, labeled in the header. */
	marks?: WaterfallMarkData[]
	/**
	 * The most ticks the axis shows (UI SDK's `WaterfallAxis`, which defaults to
	 * 6). A narrow axis shows fewer, so that no two labels overlap.
	 */
	maxTicks?: number
	/** Whether to render the header row (names, axis, marks). Default `true`. */
	header?: boolean
	/**
	 * A span's status, filling its bar with that role's color (`danger`,
	 * `warning`, `success`, `info`); `undefined` keeps the neutral fill. Read per
	 * row, so a failed connection can stand out.
	 */
	getTone?: (item: Sdk.WaterfallDataItem) => WaterfallTone | undefined
	/** Pins the rows to one density step; omitted, they follow the size theme. */
	size?: SizeName
	/** StyleX overrides for the waterfall, composed after Glaze's. */
	styles?: StyleArg
}

const own = [
	'nameLabel',
	'nameWidth',
	'timelineLabel',
	'columns',
	'marks',
	'maxTicks',
	'header',
	'getTone',
	'size',
	'styles',
] as const

/**
 * UI SDK's `Waterfall` props verbatim (docs: `@ui-sdk/solid`
 * `components/waterfall.md`): `items` (every span, nested by `children`),
 * `range`, `value` / `defaultValue` / `onValueChange` (the selected span),
 * `expanded` / `defaultExpanded` / `onExpandedChange`, `onHighlight`, `format`,
 * `locale`, `getBarLabel`, `controller` (`createWaterfallController()`),
 * `render`, and the treegrid's native attributes (name it with `aria-label`),
 * plus Glaze's data props. Glaze renders the rows: there are no `children`;
 * free-form rows use `@ui-sdk/solid/waterfall`.
 */
export type WaterfallProps = Omit<
	ComponentProps<typeof Sdk.Waterfall>,
	keyof WaterfallOwn | 'children'
> &
	WaterfallOwn

/** Fluid Functionalism waterfall: spans on a shared time axis, one tab stop. */
export function Waterfall(props: WaterfallProps) {
	const rest = omit(
		props as Record<string, unknown>,
		...own,
		'class',
		'style',
		'children',
		'onExpandedChange',
	) as ComponentProps<typeof Sdk.Waterfall>
	// Which spans are open: the controlled `expanded`, or what UI SDK last
	// committed. The app's callback runs first and may cancel.
	const [open, setOpen] = createSignal<string[]>(props.defaultExpanded ?? [])
	const expanded = () => props.expanded ?? open()
	const rows = createMemo(() =>
		Sdk.visibleWaterfallRows(props.items, expanded()),
	)
	const columns = () => props.columns ?? []
	const look = createMemo(() =>
		waterfallStyle({
			size: props.size,
			nameWidth: props.nameWidth,
			columns: columns().length,
			rows: rows().length,
			marked: (props.marks?.length ?? 0) > 0,
		}),
	)
	const onExpandedChange: Sdk.WaterfallOptions['onExpandedChange'] = (
		next,
		details,
	) => {
		props.onExpandedChange?.(next, details)
		if (!details.canceled) setOpen(next)
	}
	return (
		<Sdk.Waterfall
			{...rest}
			onExpandedChange={onExpandedChange}
			{...withStyleX(() => look().root(props.styles), props)}
			ref={[
				rest.ref,
				motion((element: HTMLElement) =>
					attachFluidHover(element, {
						rows: '[data-slot="waterfall-row"]',
						highlight: look().highlight(),
					}),
				),
			]}
		>
			<Show when={props.header !== false}>
				<WaterfallHeader
					nameLabel={props.nameLabel ?? 'Name'}
					timelineLabel={props.timelineLabel ?? 'Timeline'}
					columns={columns()}
					marks={props.marks ?? []}
					maxTicks={props.maxTicks}
					scale={() => [
						props.range?.[0],
						props.range?.[1],
						props.items,
						props.format,
						props.locale,
						props.maxTicks,
					]}
					look={look()}
				/>
			</Show>
			<For each={rows()} keyed={(row) => row.item.value}>
				{(row) => (
					<WaterfallSpan
						item={row().item}
						columns={columns()}
						tone={props.getTone?.(row().item)}
						look={rowLook}
						size={props.size}
					/>
				)}
			</For>
		</Sdk.Waterfall>
	)
}

type Look = ReturnType<typeof waterfallStyle>

// Row parts do not depend on `rows().length` or `marked`, so sharing one
// static look keeps every row out of `rows`'s subscriber set.
const rowLook = waterfallStyle()

// The least space between two tick labels.
const tickGap = 8

/** Tick labels that leave no room after the last visible label, in visual order. */
function overlappingLabels(axis: HTMLElement) {
	const labels = [
		...axis.querySelectorAll<HTMLElement>(
			'[data-slot="waterfall-tick"] > span:last-child',
		),
	]
		.map((label) => ({ label, box: label.getBoundingClientRect() }))
		.sort((a, b) => a.box.left - b.box.left)
	let right = -Infinity
	return labels
		.filter(({ box }) => {
			if (box.left < right + tickGap) return true
			right = box.right
			return false
		})
		.map(({ label }) => label)
}

/**
 * UI SDK places ticks on round times, so even the smallest tick budget can
 * produce neighboring labels. Keep their lines and hide the labels that
 * still collide after the budget has reached its minimum.
 */
function fitTicks(
	fit: () => number,
	setFit: (fit: number | undefined) => void,
	scale: () => unknown,
) {
	return motion((axis: HTMLElement) => {
		let frame = 0
		const check = () => {
			frame = 0
			const overlaps = overlappingLabels(axis)
			if (overlaps.length === 0) return
			if (fit() > 2) {
				setFit(fit() - 1)
				frame = requestAnimationFrame(check)
				return
			}
			for (const label of overlaps) label.dataset.overlapping = ''
		}
		const reset = () => {
			for (const label of axis.querySelectorAll('[data-overlapping]')) {
				label.removeAttribute('data-overlapping')
			}
			setFit(undefined)
			cancelAnimationFrame(frame)
			frame = requestAnimationFrame(check)
		}
		const observer = new ResizeObserver(reset)
		observer.observe(axis)
		const fonts = axis.ownerDocument.fonts
		fonts.addEventListener('loadingdone', reset)
		return () => {
			fonts.removeEventListener('loadingdone', reset)
			observer.disconnect()
			cancelAnimationFrame(frame)
		}
	}, scale)
}

/** The header row: the name, the data columns, the timeline's axis and marks. */
function WaterfallHeader(props: {
	nameLabel: string
	timelineLabel: string
	columns: WaterfallColumn[]
	marks: WaterfallMarkData[]
	maxTicks?: number
	/** What the axis's scale follows: the range and the spans. */
	scale: () => unknown
	look: Look
}) {
	// The count the labels fit in; undefined (the server, a new width) is
	// `maxTicks`, UI SDK's 6 by default.
	const [fit, setFit] = createSignal<number | undefined>(undefined)
	const maxTicks = () => fit() ?? props.maxTicks ?? 6
	return (
		<Sdk.WaterfallHeaderRow {...props.look.headerRow()}>
			<Sdk.WaterfallColumnHeader {...props.look.columnHeader()}>
				{props.nameLabel}
			</Sdk.WaterfallColumnHeader>
			<For each={props.columns}>
				{(column) => (
					<Sdk.WaterfallColumnHeader {...props.look.columnHeaderEnd()}>
						{column.label}
					</Sdk.WaterfallColumnHeader>
				)}
			</For>
			<Sdk.WaterfallColumnHeader
				aria-label={props.timelineLabel}
				{...props.look.columnHeaderTimeline()}
			>
				<Sdk.WaterfallAxis
					maxTicks={maxTicks()}
					ref={fitTicks(maxTicks, setFit, props.scale)}
					{...props.look.axis()}
				>
					{(state: Sdk.WaterfallAxisState) => (
						<For each={state.ticks} keyed={(tick) => tick.time}>
							{(tick) => (
								<Sdk.WaterfallTick time={tick().time}>
									<span {...props.look.tickLine()} />
									<span {...props.look.tickLabel()}>{tick().label}</span>
								</Sdk.WaterfallTick>
							)}
						</For>
					)}
				</Sdk.WaterfallAxis>
				<For each={props.marks}>
					{(mark) => (
						<Sdk.WaterfallMark time={mark.time} {...props.look.mark()}>
							<span {...props.look.markLine()} />
							<span {...props.look.markLabel()}>{mark.label}</span>
						</Sdk.WaterfallMark>
					)}
				</For>
			</Sdk.WaterfallColumnHeader>
		</Sdk.WaterfallHeaderRow>
	)
}

/** One span: the name with its indicator, the data cells, the bar. */
function WaterfallSpan(props: {
	item: Sdk.WaterfallDataItem
	columns: WaterfallColumn[]
	tone: WaterfallTone | undefined
	look: Look
	size?: SizeName
}) {
	const pill = () => waterfallStyle({ tone: props.tone }).pill()
	return (
		<Sdk.WaterfallRow value={props.item.value} {...props.look.row()}>
			<Sdk.WaterfallRowHeader {...props.look.rowHeader()}>
				<Show
					when={props.item.children}
					fallback={<span aria-hidden="true" {...props.look.spacer()} />}
				>
					<Sdk.WaterfallIndicator {...props.look.indicator()}>
						<IconChevronRight aria-hidden="true" {...props.look.glyph()} />
					</Sdk.WaterfallIndicator>
				</Show>
				<span {...props.look.label()}>{props.item.label}</span>
			</Sdk.WaterfallRowHeader>
			<For each={props.columns}>
				{(column) => (
					<Sdk.WaterfallCell {...props.look.cell()}>
						{column.cell(props.item)}
					</Sdk.WaterfallCell>
				)}
			</For>
			<Sdk.WaterfallBar {...props.look.bar()}>
				<span aria-hidden="true" {...pill()} />
			</Sdk.WaterfallBar>
		</Sdk.WaterfallRow>
	)
}
