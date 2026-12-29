import type { StyleXStyles } from '@stylexjs/stylex'

import * as Sdk from '@ui-sdk/solid/popover'
import { createSignal, omit, onSettled, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { PopoverStyleOptions } from '../stylex/popover'

import { withStyleX } from '../stylex/compose'
import { popoverStyle, popoverStyleList } from '../stylex/popover'
import { surfaceLevel } from '../stylex/surface'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from './scroll-area'
import { SurfaceContent, useSurface } from './surface'

// The Fluid popover on UI SDK's Popover (docs/ui-sdk-migration/components/popover.md).
// UI SDK owns the trigger wiring, placement and flipping, dismissal (Escape,
// outside press, focus leaving), focus (into the panel on open, back to the
// trigger on close), naming (title and description) and presence (the panel
// mounts while open and stays through its exit). Glaze adds the look: the
// raised surface, the scrolling body and the Fluid popup motion, in CSS. Built
// from public layers only: `primitives/popover`, `stylex/popover` and the
// ScrollArea and surface components.

export {
	createPopoverController,
	type PopoverController,
	type PopoverContentState,
	type PopoverDismissReason,
	type PopoverFinalFocus,
	type PopoverInitialFocus,
	type PopoverOpenChangeReason,
	type PopoverPayloadChangeReason,
	type PopoverTriggerState,
} from '@ui-sdk/solid/popover'

export type PopoverProps = ComponentProps<typeof Sdk.Popover>

/**
 * A panel anchored to its trigger, non-modal by default (`modal` traps focus or
 * makes the page inert). UI SDK's `Popover`, unchanged: `open` / `defaultOpen`
 * / `onOpenChange(open, details)`, `dismissible`, `openOnHover`, and
 * `controller` (`createPopoverController()`) to open, close or read it from
 * anywhere.
 */
export function Popover(props: PopoverProps) {
	return <Sdk.Popover {...props} />
}

export type PopoverTriggerProps = ComponentProps<typeof Sdk.PopoverTrigger>

/**
 * The button that opens the popover; compose a Glaze button through
 * function-form `render` (`render={(props) => <button {...props} {...button()}
 * />}`). A trigger outside the popover connects with `controller` and may carry
 * a `payload` for the content.
 */
export function PopoverTrigger(props: PopoverTriggerProps) {
	return <Sdk.PopoverTrigger {...props} />
}

export type PopoverCloseProps = ComponentProps<typeof Sdk.PopoverClose>

/** A button that closes the popover (reason `close-press`). */
export function PopoverClose(props: PopoverCloseProps) {
	return <Sdk.PopoverClose {...props} />
}

type PopoverContentOwn = {
	/**
	 * Styles for the padded, scrolling body inside the panel (padding, gap,
	 * layout). `styles` applies to the panel itself: width, surface, radius.
	 */
	contentStyles?: StyleArg
	/** Pins the panel to one density step; omitted, it follows the size theme. */
	size?: PopoverStyleOptions['size']
	/**
	 * Styles for the panel (the dialog element); dynamic recipes work (their
	 * custom properties are merged with `style`; give `style` as an object or a
	 * function returning one, since a changing text style rewrites the panel's
	 * inline position). The panel presents as a floating popover or, with
	 * `presentation="sheet"` (or `"auto"` on a small touch screen), as a sheet:
	 * key layout on `data-presentation` (as
	 * `':is([data-presentation="popover"])'`) when it should differ, and leave a
	 * sheet's movement to UI SDK.
	 */
	styles?: StyleArg
}

/**
 * UI SDK's content props verbatim (placement `side` / `align` / `sideOffset` /
 * `alignOffset` / `collisionPadding` / `anchor`, `initialFocus`, `finalFocus`,
 * `container`, `keepMounted`, `render`, every native attribute and handler of
 * the panel), plus Glaze's style props.
 */
export type PopoverContentProps<Payload = unknown> = Omit<
	ComponentProps<typeof Sdk.PopoverContent<Payload>>,
	keyof PopoverContentOwn
> &
	PopoverContentOwn

const defaultSideOffset = 6

/**
 * The panel: the Fluid popup surface two levels above the one it opens on, with
 * the level-3 shadow, a padded body that scrolls inside it, and the Fluid popup
 * motion (enter on the moderate spring, exit on its tween) in CSS. Raised parts
 * inside land on the panel's surface level. `sideOffset` defaults to 6px;
 * `children` may be a function of the content state (its `payload`). Floating
 * (`data-presentation="popover"`), it is at most 320px wide and unfolds from
 * its anchor; as a sheet it spans the bottom of the screen, up to 85% of its
 * height, and UI SDK moves and swipes it.
 */
export function PopoverContent<Payload = unknown>(
	props: PopoverContentProps<Payload>,
) {
	const rest = omit(
		props,
		'contentStyles',
		'size',
		'styles',
		'class',
		'style',
		'children',
		'sideOffset',
	)
	// Two steps above the surface it opens on, with the level-3 shadow (FF
	// ColorPickerPopover).
	const level = surfaceLevel(useSurface() + 2)
	const options = () => ({ size: props.size, level })
	// The body's parts are Glaze ScrollArea parts: their look and the popover's
	// compose on one element through the style lists.
	const list = () => popoverStyleList(options())
	const body = (state: Sdk.PopoverContentState<Payload>) => {
		// A body of text only makes the viewport a tab stop (UI SDK), so keyboard
		// users can scroll it. It is a region named as the dialog is: the app's
		// `aria-label` / `aria-labelledby`, else the title inside it, else what UI
		// SDK labels the dialog by (its trigger).
		let viewport: HTMLDivElement | undefined
		const [named, setNamed] = createSignal<string>()
		onSettled(() => {
			const title = viewport?.querySelector('[data-slot="popover-title"]')
			setNamed(
				title?.id ||
					viewport
						?.closest('[role="dialog"]')
						?.getAttribute('aria-labelledby') ||
					undefined,
			)
		})
		const label = () => props['aria-label']
		const labelledby = () =>
			props['aria-labelledby'] ?? (label() ? undefined : named())
		return (
			<ScrollArea styles={list().scroll}>
				<ScrollAreaViewport
					ref={(element) => (viewport = element)}
					role="region"
					aria-label={label()}
					aria-labelledby={labelledby()}
					styles={list().viewport}
				>
					<ScrollAreaContent
						styles={[...list().body, props.contentStyles] as StyleXStyles}
					>
						<SurfaceContent level={level} state={state}>
							{props.children}
						</SurfaceContent>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
		)
	}
	return (
		<Sdk.PopoverContent<Payload>
			{...rest}
			sideOffset={props.sideOffset ?? defaultSideOffset}
			{...withStyleX(
				() => popoverStyle(options()).content(props.styles),
				props,
			)}
		>
			{(state: Sdk.PopoverContentState<Payload>) => body(state)}
		</Sdk.PopoverContent>
	)
}

type PopoverTitleOwn = {
	/** StyleX overrides for the title, composed after Glaze's. */
	styles?: StyleArg
}

export type PopoverTitleProps = Omit<
	ComponentProps<typeof Sdk.PopoverTitle>,
	keyof PopoverTitleOwn
> &
	PopoverTitleOwn

/**
 * The heading (`h2`) names the panel unless the content supplies its own
 * `aria-label` or `aria-labelledby`.
 */
export function PopoverTitle(props: PopoverTitleProps) {
	return (
		<Sdk.PopoverTitle
			{...omit(props, 'styles')}
			{...withStyleX(() => popoverStyle().title(props.styles), props)}
		/>
	)
}

type PopoverDescriptionOwn = {
	/** StyleX overrides for the description, composed after Glaze's. */
	styles?: StyleArg
}

export type PopoverDescriptionProps = ComponentProps<
	typeof Sdk.PopoverDescription
> &
	PopoverDescriptionOwn

/** Describes the popover (a `p`); the panel is described by it. */
export function PopoverDescription(props: PopoverDescriptionProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	return (
		<Sdk.PopoverDescription
			{...rest}
			{...withStyleX(() => popoverStyle().description(props.styles), props)}
		/>
	)
}
