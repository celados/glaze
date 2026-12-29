import { dynamic } from '@solidjs/web'
import * as Sdk from '@ui-sdk/solid/accordion'
import { createContext, omit, useContext, type ComponentProps } from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type { AccordionStyleOptions } from '../stylex/accordion'
import type { StyleArg } from '../stylex/compose'

import { accordionStyle } from '../stylex/accordion'
import { withStyleX } from '../stylex/compose'
import { IconChevronRight } from './icons'

// Fluid Functionalism Accordion on UI SDK's Accordion
// (docs/ui-sdk-migration/components/accordion.md). UI SDK owns the open items,
// the heading / button / region wiring, the keyboard (Tab between triggers,
// Enter and Space), panel mounting, find in page and the panel's measured
// height (`--accordion-panel-height`). Glaze adds the look: the trigger row
// (label and chevron), the hover fill, the open tint and the focus ring, and
// the panel's height and fade, all CSS on UI SDK's attributes. Built from
// public layers only: `primitives/accordion` and `stylex/accordion`.

export {
	createAccordionController,
	type AccordionChangeOptions,
	type AccordionController,
	type AccordionHeaderState,
	type AccordionItemState,
	type AccordionPanelState,
	type AccordionState,
	type AccordionTriggerState,
	type AccordionValueChangeReason,
} from '@ui-sdk/solid/accordion'

export type { AccordionHighlight } from '../stylex/accordion'

// The root's options, read by the items, triggers and panels it holds.
type AccordionLook = { options: () => AccordionStyleOptions }
const AccordionLookContext = createContext<AccordionLook>({
	options: () => ({}),
})

type AccordionOwn = {
	/**
	 * What an open item tints: `item` (default) paints the row and its panel as
	 * one block while it stays open; `trigger` tints the open row while it is
	 * hovered.
	 */
	highlight?: AccordionStyleOptions['highlight']
	/** Pins the rows to one density step; omitted, they follow the size theme. */
	size?: AccordionStyleOptions['size']
	/** StyleX overrides for the root, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `Accordion` props verbatim (docs: `@ui-sdk/solid`
 * `components/accordion.md`): `value` / `defaultValue` / `onValueChange(value,
 * details)` over the items' value type `A` (always an array), `multiple`,
 * `collapsible` (default true), `disabled`, `keepMounted`, `hiddenUntilFound`,
 * `controller` (`createAccordionController<A>()`), `render`, and the root
 * `<div>`'s attributes and handlers. Glaze adds its look.
 */
export type AccordionProps<A extends string = string, B = unknown> = Omit<
	ComponentProps<typeof Sdk.Accordion<A, B>>,
	keyof AccordionOwn
> &
	AccordionOwn

/**
 * A stack of items that each open a section (FF Accordion) on UI SDK's
 * Accordion. A hovered row fills, an open item holds a tint (`highlight`), its
 * chevron turns and its panel springs open; keyboard focus rings the row. `A`
 * is inferred from `value`, `defaultValue`, `onValueChange` or `controller`.
 */
export function Accordion<A extends string = string, B = unknown>(
	props: AccordionProps<A, B>,
) {
	const rest = omit(props, 'highlight', 'size', 'styles', 'class', 'style')
	const options = (): AccordionStyleOptions => ({
		highlight: props.highlight,
		size: props.size,
	})
	const look: AccordionLook = { options }
	const root = () => accordionStyle(options()).root(props.styles)
	return (
		<AccordionLookContext value={look}>
			<Sdk.Accordion<A, B> {...rest} {...withStyleX(root, props)} />
		</AccordionLookContext>
	)
}

type AccordionItemOwn = {
	/** StyleX overrides for the item, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `AccordionItem` props verbatim (`value`, `disabled`,
 * `onOpenChange(open, details)`, `onOpenChangeComplete(open)`, `render`, the
 * `<div>`'s attributes). Its children are the item's header and panel.
 */
export type AccordionItemProps<A extends string = string> = ComponentProps<
	typeof Sdk.AccordionItem<A>
> &
	AccordionItemOwn

/** An item: a header with its trigger, and the panel it opens. */
export function AccordionItem<A extends string = string>(
	props: AccordionItemProps<A>,
) {
	const look = useContext(AccordionLookContext)
	return (
		<Sdk.AccordionItem<A>
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(
				() => accordionStyle(look.options()).item(props.styles),
				props,
			)}
		/>
	)
}

type AccordionHeaderOwn = {
	/** StyleX overrides for the heading, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `AccordionHeader` props verbatim: an `<h3>` by default; choose the
 * level that fits the page with `render={(props) => <h4 {...props} />}`. Its
 * child is the item's `AccordionTrigger`.
 */
export type AccordionHeaderProps = Omit<
	ComponentProps<typeof Sdk.AccordionHeader>,
	keyof AccordionHeaderOwn
> &
	AccordionHeaderOwn

/** The heading around an item's trigger, with no heading look of its own. */
export function AccordionHeader(props: AccordionHeaderProps) {
	return (
		<Sdk.AccordionHeader
			{...omit(props, 'styles', 'class', 'style')}
			{...withStyleX(() => accordionStyle().header(props.styles), props)}
		/>
	)
}

type AccordionTriggerOwn = {
	/** The row's text; it names the trigger and labels the panel. */
	label: string
	/**
	 * The turning glyph (FF `chevron-right`): it points to the line's end and
	 * turns toward the panel when the item opens. Defaults to Lucide's.
	 */
	icon?: IconComponent
	/** StyleX overrides for the trigger, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `AccordionTrigger` props verbatim (`disabled`, `render`, and the
 * `<button>`'s attributes and handlers, which land on the trigger). Glaze adds
 * `label` and `icon`. `children` is withheld: the row's structure is Glaze's;
 * free-form content uses `@ui-sdk/solid/accordion` directly.
 */
export type AccordionTriggerProps = Omit<
	ComponentProps<typeof Sdk.AccordionTrigger>,
	keyof AccordionTriggerOwn | 'children'
> &
	AccordionTriggerOwn

/** The row: a label that does not reflow when it opens, and the chevron. */
export function AccordionTrigger(props: AccordionTriggerProps) {
	const look = useContext(AccordionLookContext)
	const rest = omit(props, 'styles', 'label', 'icon', 'class', 'style')
	const Icon = dynamic(() => props.icon ?? (IconChevronRight as IconComponent))
	const a = () => accordionStyle(look.options())
	return (
		<Sdk.AccordionTrigger
			{...rest}
			{...withStyleX(() => a().trigger(props.styles), props)}
		>
			<span {...a().label()}>
				<span aria-hidden="true" {...a().labelReserve()}>
					{props.label}
				</span>
				<span {...a().labelText()}>{props.label}</span>
			</span>
			<span aria-hidden="true" {...a().chevron()}>
				<Icon {...a().glyph()} />
			</span>
		</Sdk.AccordionTrigger>
	)
}

type AccordionPanelOwn = {
	/** StyleX overrides for the panel, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `AccordionPanel` props verbatim (`keepMounted`, `hiddenUntilFound`,
 * `render`, the `<div>`'s attributes). The panel is the app's region:
 * `children` (a value or a function of the panel's state).
 */
export type AccordionPanelProps = Omit<
	ComponentProps<typeof Sdk.AccordionPanel>,
	keyof AccordionPanelOwn
> &
	AccordionPanelOwn

/** The item's region: its height springs open and closed. */
export function AccordionPanel(props: AccordionPanelProps) {
	return (
		<Sdk.AccordionPanel
			{...omit(props, 'styles', 'class', 'style', 'children')}
			{...withStyleX(() => accordionStyle().panel(props.styles), props)}
		>
			{(state: Sdk.AccordionPanelState) => {
				const children = props.children
				return (
					<div {...accordionStyle().body()}>
						{typeof children === 'function' ? children(state) : children}
					</div>
				)
			}}
		</Sdk.AccordionPanel>
	)
}
