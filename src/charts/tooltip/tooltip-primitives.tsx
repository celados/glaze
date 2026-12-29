// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/tooltip/tooltip-primitives.tsx at 9bdabac.
// bklit's tooltip building blocks as plain DOM for the native tooltip body; the native tooltip owns positioning, flip, portal and motion.
// The crosshair and focus-dot primitives are table entries (see charts/tooltip/tooltip-carriers.ts).
import type { JSX } from '@solidjs/web'

import { For, Show } from 'solid-js'

import type { StyleInput } from '../style'

import { intFmt } from '../format'
import { hasText, isNumber } from '../guards'
import { cssOf } from '../style'

/** One row of a tooltip: a colored dot, a label and a value. */
export interface TooltipRow {
	/** Color of the dot before the label. */
	readonly color: string
	/** Row label, usually the series name. */
	readonly label: string
	/** Row value. Numbers are formatted in the en-US number format; strings are shown as given. */
	readonly value: string | number
}

/** Props of `TooltipContent`. */
interface TooltipContentProps {
	/** Heading above the rows, for example the formatted date. */
	readonly title?: string
	/** The rows to show, one per series. */
	readonly rows: readonly TooltipRow[]
	/** Extra content rendered below the rows, for example marker details. */
	readonly children?: JSX.Element
	/** Class names added to the content wrapper. */
	readonly class?: string
}

const MUTED = 'var(--chart-tooltip-muted, var(--chart-foreground-muted))'

const CONTENT_STYLE = cssOf({
	minWidth: 140,
	padding: '10px 12px',
	fontSize: 14,
})
const TITLE_STYLE = cssOf({
	fontSize: 12,
	lineHeight: '16px',
	fontWeight: 500,
	marginBottom: 8,
	textAlign: 'left',
})
const ROWS_STYLE = cssOf({ display: 'flex', flexDirection: 'column', gap: 6 })
const ROW_STYLE = cssOf({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'space-between',
	gap: 16,
})
const ROW_LABEL_STYLE = cssOf({ display: 'flex', alignItems: 'center', gap: 8 })
// bklit `text-sm`: 14px / 20px.
const LABEL_TEXT_STYLE = cssOf({ color: MUTED, lineHeight: '20px' })
const VALUE_STYLE = cssOf({
	fontVariantNumeric: 'tabular-nums',
	fontWeight: 500,
	lineHeight: '20px',
})
const CHILDREN_STYLE = cssOf({ marginTop: 8 })

const dotStyle = (color: string) =>
	cssOf({
		width: 10,
		height: 10,
		flexShrink: 0,
		borderRadius: '50%',
		background: color,
	})

const formatValue = (value: TooltipRow['value']) =>
	isNumber(value) ? intFmt(value) : value

/**
 * The standard tooltip body: an optional title, one row per series and optional extra content below. Use it inside the tooltip's `content` to keep the default look.
 */
export function TooltipContent(props: TooltipContentProps) {
	return (
		<div class={props.class} style={CONTENT_STYLE}>
			<Show when={hasText(props.title)}>
				<div style={TITLE_STYLE}>{props.title}</div>
			</Show>
			<div style={ROWS_STYLE}>
				{/* Rows are rebuilt on every pointer move; each slot keeps its DOM and updates in place. */}
				<For each={props.rows} keyed={false}>
					{(row) => (
						<div style={ROW_STYLE}>
							<span style={ROW_LABEL_STYLE}>
								<span style={dotStyle(row().color)} />
								<span style={LABEL_TEXT_STYLE}>{row().label}</span>
							</span>
							<span style={VALUE_STYLE}>{formatValue(row().value)}</span>
						</div>
					)}
				</For>
			</div>
			<Show when={props.children}>
				<div style={CHILDREN_STYLE}>{props.children}</div>
			</Show>
		</div>
	)
}

/** Props of `TooltipBox`. */
interface TooltipBoxProps {
	/**
	 * Render the box. Nothing is rendered when false.
	 * @default true
	 */
	readonly visible?: boolean
	/** Class names added to the box. */
	readonly class?: string
	/** Content of the box. */
	readonly children?: JSX.Element
	/** Inline styles merged into the box, after the defaults. */
	readonly panelStyle?: StyleInput
	/** Background color of the box (a color or a CSS variable). */
	readonly backgroundColor?: string
}

/**
 * A wrapper for custom tooltip content that applies a minimum width and optional style overrides. The chart positions and animates the tooltip panel itself.
 */
export function TooltipBox(props: TooltipBoxProps) {
	const style = () =>
		cssOf({
			minWidth: 140,
			overflow: 'hidden',
			...(hasText(props.backgroundColor)
				? { backgroundColor: props.backgroundColor }
				: null),
			...props.panelStyle,
		})
	return (
		<Show when={props.visible !== false}>
			<div class={props.class} style={style()}>
				{props.children}
			</div>
		</Show>
	)
}
