import * as Sdk from '@ui-sdk/solid/drawer'
import { omit, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { DrawerStyleOptions } from '../stylex/drawer'

import { DialogScope } from '../primitives/dialog-scope'
import { withStyleX } from '../stylex/compose'
import { drawerStyle } from '../stylex/drawer'
import { surfaceLevel } from '../stylex/surface'
import { SurfaceContent, useSurface } from './surface'

// The Fluid drawer on UI SDK's Drawer (docs/ui-sdk-migration/components/drawer.md).
// UI SDK owns everything a sheet does: Dialog's focus, modality and dismissal,
// the edge it comes from (`side`), dragging and flinging with its spring,
// snap points and the handle's keys, the backdrop's dim, nested sheets,
// reduced motion and presence. Glaze adds the look: the raised sheet with its
// rounded inner edge, the scrim's color and the handle's grip. Built from
// public layers only: `primitives/drawer`, `stylex/drawer` and the surface
// component.

export {
	createDrawerController,
	type DrawerContentState,
	type DrawerController,
	type DrawerDismissAttemptDetails,
	type DrawerDismissReason,
	type DrawerHandleState,
	type DrawerOpenChangeReason,
	type DrawerPayloadChangeReason,
	type DrawerSnapPointChangeReason,
	type DrawerSide,
	type SnapPoint,
} from '@ui-sdk/solid/drawer'

export type DrawerProps = ComponentProps<typeof Sdk.Drawer>

/**
 * A sheet from an edge of the screen. UI SDK's `Drawer`, unchanged: `open` /
 * `defaultOpen` / `onOpenChange(open, details)` (reason `swipe` included),
 * `side` (`bottom` by default; `top`, `left`, `right`, `start`, `end`),
 * `snapPoints` / `snapPoint` / `defaultSnapPoint` / `onSnapPointChange`,
 * `modal` and `modalAbove`, `dismissible` / `onDismissAttempt`,
 * `closeOnOutsidePress`, `driver`, `physics`, and `controller`
 * (`createDrawerController()`).
 */
export function Drawer(props: DrawerProps) {
	return <Sdk.Drawer {...props} />
}

export type DrawerTriggerProps = ComponentProps<typeof Sdk.DrawerTrigger>

/**
 * The button that opens the drawer; compose a Glaze button through
 * function-form `render`. A trigger outside the drawer connects with
 * `controller`.
 */
export function DrawerTrigger(props: DrawerTriggerProps) {
	return <Sdk.DrawerTrigger {...props} />
}

export type DrawerCloseProps = ComponentProps<typeof Sdk.DrawerClose>

/**
 * A button that closes the drawer, reporting its `value` as the `returnValue`
 * (an action sheet's choice).
 */
export function DrawerClose(props: DrawerCloseProps) {
	return <Sdk.DrawerClose {...props} />
}

type DrawerBackdropOwn = {
	/** StyleX overrides for the scrim, composed after Glaze's. */
	styles?: StyleArg
}

export type DrawerBackdropProps = Omit<
	ComponentProps<typeof Sdk.DrawerBackdrop>,
	keyof DrawerBackdropOwn
> &
	DrawerBackdropOwn

/**
 * The scrim behind a modal drawer. UI SDK dims it with the sheet's travel (its
 * opacity is UI SDK's); Glaze gives it its color.
 */
export function DrawerBackdrop(props: DrawerBackdropProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	return (
		<Sdk.DrawerBackdrop
			{...rest}
			{...withStyleX(() => drawerStyle().backdrop(props.styles), props)}
		/>
	)
}

type DrawerContentOwn = {
	/** Pins the sheet to one density step; omitted, it follows the size theme. */
	size?: DrawerStyleOptions['size']
	/**
	 * Styles for the sheet (its size, surface, corners); dynamic recipes work
	 * (give `style` as an object or a function returning one). Leave its
	 * `translate` to UI SDK.
	 */
	styles?: StyleArg
}

/**
 * UI SDK's content props verbatim (`initialFocus`, `finalFocus`, `container`,
 * `keepMounted`, `render`, every native attribute and handler of the sheet),
 * plus Glaze's style props.
 */
export type DrawerContentProps<Payload = unknown> = Omit<
	ComponentProps<typeof Sdk.DrawerContent<Payload>>,
	keyof DrawerContentOwn
> &
	DrawerContentOwn

/**
 * The sheet: a raised surface two levels above the one it opens on (FF's
 * mobile drawer), with the
 * edge away from the screen's rounded, padded, its children in a column. A
 * bottom or top sheet spans the width (at most the viewport's height less
 * 48px), a side sheet the height. Long content goes in a Glaze `ScrollArea`
 * with `flex: 1 1 auto; min-height: 0`: UI SDK scrolls it before it drags the sheet.
 * `children` may be a function of the content state.
 */
export function DrawerContent<Payload = unknown>(
	props: DrawerContentProps<Payload>,
) {
	const rest = omit(props, 'size', 'styles', 'class', 'style', 'children')
	const level = surfaceLevel(useSurface() + 2)
	return (
		<Sdk.DrawerContent<Payload>
			{...rest}
			{...withStyleX(
				() => drawerStyle({ size: props.size, level }).content(props.styles),
				props,
			)}
		>
			{(state: Sdk.DrawerContentState<Payload>) => (
				<DialogScope value={true}>
					<SurfaceContent level={level} state={state}>
						{props.children}
					</SurfaceContent>
				</DialogScope>
			)}
		</Sdk.DrawerContent>
	)
}

type DrawerHandleOwn = {
	/** StyleX overrides for the handle, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's handle props verbatim (`render`, its native attributes and
 * handlers), plus `styles`. `children` is withheld: Glaze draws the grip. Give
 * it an `aria-label` ("Resize").
 */
export type DrawerHandleProps = Omit<
	ComponentProps<typeof Sdk.DrawerHandle>,
	keyof DrawerHandleOwn | 'children'
> &
	DrawerHandleOwn

/**
 * The grip at the sheet's top: a button that steps to the next snap point on a
 * press, and moves between them with the arrow keys, Home and End.
 */
export function DrawerHandle(props: DrawerHandleProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	return (
		<Sdk.DrawerHandle
			{...rest}
			{...withStyleX(() => drawerStyle().handle(props.styles), props)}
		/>
	)
}

type DrawerTitleOwn = {
	/** StyleX overrides for the title, composed after Glaze's. */
	styles?: StyleArg
}

export type DrawerTitleProps = Omit<
	ComponentProps<typeof Sdk.DrawerTitle>,
	keyof DrawerTitleOwn
> &
	DrawerTitleOwn

/** Names the drawer (an `h2`); the sheet is labelled by it. */
export function DrawerTitle(props: DrawerTitleProps) {
	return (
		<Sdk.DrawerTitle
			{...omit(props, 'styles')}
			{...withStyleX(() => drawerStyle().title(props.styles), props)}
		/>
	)
}

type DrawerDescriptionOwn = {
	/** StyleX overrides for the description, composed after Glaze's. */
	styles?: StyleArg
}

export type DrawerDescriptionProps = Omit<
	ComponentProps<typeof Sdk.DrawerDescription>,
	keyof DrawerDescriptionOwn
> &
	DrawerDescriptionOwn

/** Describes the drawer (a `p`) while it is rendered. */
export function DrawerDescription(props: DrawerDescriptionProps) {
	return (
		<Sdk.DrawerDescription
			{...omit(props, 'styles')}
			{...withStyleX(() => drawerStyle().description(props.styles), props)}
		/>
	)
}
