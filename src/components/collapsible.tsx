import type { JSX } from '@solidjs/web'

import * as Sdk from '@ui-sdk/solid/collapsible'
import { createContext, omit, useContext, type ComponentProps } from 'solid-js'

import type { CollapsibleStyleOptions } from '../stylex/collapsible'
import type { StyleArg } from '../stylex/compose'

import { collapsibleStyle } from '../stylex/collapsible'
import { withStyleX } from '../stylex/compose'
import { IconChevronRight } from './icons'

// Fluid Functionalism's disclosure (ThinkingSteps' trigger row and panel) on
// UI SDK's Collapsible (docs/ui-sdk-migration/components/collapsible.md). UI
// SDK owns the open state, the button, `aria-expanded` / `aria-controls`, the
// keys, find in page, mounting and the panel's measured height. Glaze adds the
// look: the row with its label and turning chevron, the hover fill, the open
// tints and the height motion, all CSS on UI SDK's attributes. Built from
// public layers only: `primitives/collapsible` and `stylex/collapsible`.

export {
	createCollapsibleController,
	type CollapsibleChangeOptions,
	type CollapsibleController,
	type CollapsibleOpenChangeReason,
	type CollapsiblePanelState,
	type CollapsibleState,
	type CollapsibleTriggerState,
} from '@ui-sdk/solid/collapsible'

export type { CollapsibleHighlight } from '../stylex/collapsible'

// The root's options, read by the trigger and panel (conventions §2, look
// context); the open state is read from UI SDK's attributes, never mirrored.
const CollapsibleLookContext = createContext<{
	options: () => CollapsibleStyleOptions
}>({ options: () => ({}) })

type CollapsibleOwn = {
	/**
	 * What an open disclosure tints: `item` paints the row and its panel as one
	 * block while open, `trigger` tints the row while it is open and hovered,
	 * `none` keeps only the hover fill.
	 *
	 * @default 'trigger'
	 */
	highlight?: CollapsibleStyleOptions['highlight']
	/** Pins it to one density step; omitted, it follows the size theme. */
	size?: CollapsibleStyleOptions['size']
	/**
	 * Removes horizontal padding from both the trigger and the panel body so
	 * their content aligns flush with surrounding copy.
	 *
	 * @default false
	 */
	flush?: CollapsibleStyleOptions['flush']
	/** StyleX overrides for the root, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `Collapsible` props verbatim (docs: `@ui-sdk/solid`
 * `components/collapsible.md`): `open` / `defaultOpen` / `onOpenChange(open,
 * details)`, `onOpenChangeComplete(open)`, `disabled`, `controller`
 * (`createCollapsibleController()`), `render`, and the root `<div>`'s
 * attributes and handlers. Its `children` are the trigger and the panel. Glaze
 * adds its look.
 */
export type CollapsibleProps = Omit<
	ComponentProps<typeof Sdk.Collapsible>,
	keyof CollapsibleOwn
> &
	CollapsibleOwn

const own = ['highlight', 'size', 'flush', 'styles'] as const

/**
 * A disclosure in Fluid Functionalism's language: the row fills on hover, the
 * chevron turns on the fast spring, and the panel's height springs to its
 * content while the opacity leads; it leaves on the fast exit tween.
 */
export function Collapsible(props: CollapsibleProps) {
	const rest = omit(props, ...own, 'class', 'style')
	const options = (): CollapsibleStyleOptions => ({
		highlight: props.highlight,
		size: props.size,
		flush: props.flush,
	})
	return (
		<CollapsibleLookContext value={{ options }}>
			<Sdk.Collapsible
				{...rest}
				{...withStyleX(
					() => collapsibleStyle(options()).root(props.styles),
					props,
				)}
			/>
		</CollapsibleLookContext>
	)
}

type CollapsibleTriggerOwn = {
	/** The row's text; it names the button. */
	label: string
	/** StyleX overrides for the trigger, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `CollapsibleTrigger` props verbatim (`render`, and the `<button>`'s
 * attributes and handlers, which land on it). Glaze adds `label` and renders
 * the row: the label and the chevron that turns as the panel opens. `children`
 * is withheld: the row's structure is Glaze's; free-form content uses
 * `@ui-sdk/solid/collapsible` directly.
 */
export type CollapsibleTriggerProps = Omit<
	ComponentProps<typeof Sdk.CollapsibleTrigger>,
	keyof CollapsibleTriggerOwn | 'children'
> &
	CollapsibleTriggerOwn

/** The row that opens and closes the panel. */
export function CollapsibleTrigger(props: CollapsibleTriggerProps) {
	const look = useContext(CollapsibleLookContext)
	const rest = omit(props, 'styles', 'label', 'class', 'style')
	const c = () => collapsibleStyle(look.options())
	return (
		<Sdk.CollapsibleTrigger
			{...rest}
			{...withStyleX(() => c().trigger(props.styles), props)}
		>
			<span {...c().label()}>{props.label}</span>
			<IconChevronRight aria-hidden="true" {...c().chevron()} />
		</Sdk.CollapsibleTrigger>
	)
}

/**
 * UI SDK's `CollapsiblePanel` props verbatim (`keepMounted`,
 * `hiddenUntilFound`, `render`, the `<div>`'s attributes and handlers). The
 * panel is the app's region: `children` (a value or a function of the panel's
 * state), inside Glaze's padded box.
 */
type CollapsiblePanelOwn = {
	/**
	 * StyleX overrides for the panel, composed after Glaze's (a layout of the
	 * app's own: width, grid, padding).
	 */
	styles?: StyleArg
}

/** UI SDK's `CollapsiblePanel` props verbatim, plus Glaze's `styles`. */
export type CollapsiblePanelProps = Omit<
	ComponentProps<typeof Sdk.CollapsiblePanel>,
	keyof CollapsiblePanelOwn
> &
	CollapsiblePanelOwn

/** The panel the trigger shows and hides; its height animates. */
export function CollapsiblePanel(props: CollapsiblePanelProps) {
	const look = useContext(CollapsibleLookContext)
	const rest = omit(props, 'styles', 'class', 'style', 'children')
	const c = () => collapsibleStyle(look.options())
	return (
		<Sdk.CollapsiblePanel
			{...rest}
			{...withStyleX(() => c().panel(props.styles), props)}
		>
			{(state: Sdk.CollapsiblePanelState): JSX.Element => {
				const children = props.children
				return (
					<div {...c().body()}>
						{typeof children === 'function' ? children(state) : children}
					</div>
				)
			}}
		</Sdk.CollapsiblePanel>
	)
}
