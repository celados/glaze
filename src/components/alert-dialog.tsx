import type { StyleXStyles } from '@stylexjs/stylex'

import * as Sdk from '@ui-sdk/solid/alert-dialog'
import { createSignal, omit, onSettled, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { DialogStyleOptions } from '../stylex/dialog'

import { withStyleX } from '../stylex/compose'
import { dialogStyle, dialogStyleList } from '../stylex/dialog'
import { surfaceLevel } from '../stylex/surface'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from './scroll-area'
import { SurfaceContent, useSurface } from './surface'

// The Fluid alert dialog on UI SDK's AlertDialog
// (docs/ui-sdk-migration/components/alert-dialog.md): a question that needs an
// answer before an action continues. UI SDK owns the `alertdialog` role, the
// always-modal page (inert, no scroll, focus trapped), Escape (an outside press
// never closes it), focus (the first Close part on open, back to the trigger
// on close), naming and description, `createConfirm()` and presence. Glaze
// adds the look, AlertDialog's (`stylex/dialog`): the centered raised panel, the
// scrim, the scrolling body and the enter and exit, in CSS. Built from public
// layers only: `primitives/alert-dialog`, `stylex/dialog` and the ScrollArea
// and surface components.

export {
	confirm,
	createAlertDialogController,
	createConfirm,
	type AlertDialogContentState,
	type AlertDialogController,
	type AlertDialogOpenChangeReason,
	type AlertDialogPayloadChangeReason,
	type AlertDialogTriggerState,
	type ConfirmOptions,
} from '@ui-sdk/solid/alert-dialog'

export type AlertDialogProps = ComponentProps<typeof Sdk.AlertDialog>

/**
 * A modal question with explicit answers. UI SDK's `AlertDialog`, unchanged:
 * `open` / `defaultOpen` / `onOpenChange(open, details)` (`details.returnValue`
 * is the answering Close part's `value`), `dismissible` / `onDismissAttempt`,
 * `persistentElements`, `pendingAnnouncement`, and `controller`
 * (`createAlertDialogController()` or `createConfirm()`). Always modal; an
 * outside press never closes it.
 */
export function AlertDialog(props: AlertDialogProps) {
	return <Sdk.AlertDialog {...props} />
}

export type AlertDialogTriggerProps = ComponentProps<
	typeof Sdk.AlertDialogTrigger
>

/**
 * The button that opens the alert dialog; compose a Glaze button through
 * function-form `render`. A trigger outside it connects with `controller` and
 * may carry a `payload` for the content.
 */
export function AlertDialogTrigger(props: AlertDialogTriggerProps) {
	return <Sdk.AlertDialogTrigger {...props} />
}

export type AlertDialogCloseProps = ComponentProps<typeof Sdk.AlertDialogClose>

/**
 * An answer: closes the dialog reporting its `value` (`"confirm"` is the
 * agreeing one `createConfirm()` resolves `true` for). Put the least
 * destructive answer first: it takes focus on open. An `action` returning a
 * Promise keeps the dialog open and the button pending until it settles.
 */
export function AlertDialogClose(props: AlertDialogCloseProps) {
	return <Sdk.AlertDialogClose {...props} />
}

type AlertDialogBackdropOwn = {
	/** StyleX overrides for the scrim, composed after Glaze's. */
	styles?: StyleArg
}

export type AlertDialogBackdropProps = Omit<
	ComponentProps<typeof Sdk.AlertDialogBackdrop>,
	keyof AlertDialogBackdropOwn
> &
	AlertDialogBackdropOwn

/** The scrim behind the alert dialog: it covers the page and fades with it. */
export function AlertDialogBackdrop(props: AlertDialogBackdropProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	return (
		<Sdk.AlertDialogBackdrop
			{...rest}
			{...withStyleX(() => dialogStyle().backdrop(props.styles), props)}
		/>
	)
}

type AlertDialogContentOwn = {
	/**
	 * Styles for the padded, scrolling body inside the panel (padding, gap,
	 * layout). `styles` applies to the panel itself: width, surface, radius.
	 */
	contentStyles?: StyleArg
	/** Pins the panel to one density step; omitted, it follows the size theme. */
	size?: DialogStyleOptions['size']
	/** The panel's width: `sm` (400px, the default), `lg` (540px), `xl` (880px). */
	width?: DialogStyleOptions['width']
	/**
	 * Styles for the panel (the alertdialog element); dynamic recipes work (give
	 * `style` as an object or a function returning one).
	 */
	styles?: StyleArg
}

/**
 * UI SDK's content props verbatim (`initialFocus`, `finalFocus`, `container`,
 * `keepMounted`, `render`, every native attribute and handler of the panel),
 * plus Glaze's style props.
 */
export type AlertDialogContentProps<Payload = unknown> = Omit<
	ComponentProps<typeof Sdk.AlertDialogContent<Payload>>,
	keyof AlertDialogContentOwn
> &
	AlertDialogContentOwn

// UI SDK types the content's state functions with Dialog's state.
type ContentState<Payload> = Parameters<
	Extract<
		NonNullable<AlertDialogContentProps<Payload>['children']>,
		(state: never) => unknown
	>
>[0]

/**
 * The panel: Dialog's raised surface four levels above the one it opens on,
 * centered, with a padded body that scrolls inside it and the Fluid enter and
 * exit in CSS. `children` may be a function of the content state (its
 * `payload`, a `createConfirm()` question).
 */
export function AlertDialogContent<Payload = unknown>(
	props: AlertDialogContentProps<Payload>,
) {
	const rest = omit(
		props,
		'contentStyles',
		'size',
		'width',
		'styles',
		'class',
		'style',
		'children',
	)
	const level = surfaceLevel(useSurface() + 4)
	const options = () => ({ size: props.size, width: props.width, level })
	const list = () => dialogStyleList(options())
	const body = (state: ContentState<Payload>) => {
		// A body of text only makes the viewport a tab stop (UI SDK), so keyboard
		// users can scroll it: a region named as the alert dialog is (the app's
		// `aria-label` / `aria-labelledby`, else the title inside it).
		let viewport: HTMLDivElement | undefined
		const [named, setNamed] = createSignal<string>()
		onSettled(() => {
			const title = viewport?.querySelector('[data-slot="alert-dialog-title"]')
			setNamed(
				title?.id ||
					viewport
						?.closest('[role="alertdialog"]')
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
		<Sdk.AlertDialogContent<Payload>
			{...rest}
			{...withStyleX(() => dialogStyle(options()).content(props.styles), props)}
		>
			{(state: ContentState<Payload>) => body(state)}
		</Sdk.AlertDialogContent>
	)
}

type AlertDialogTitleOwn = {
	/** StyleX overrides for the title, composed after Glaze's. */
	styles?: StyleArg
}

export type AlertDialogTitleProps = Omit<
	ComponentProps<typeof Sdk.AlertDialogTitle>,
	keyof AlertDialogTitleOwn
> &
	AlertDialogTitleOwn

/** The question (an `h2`); the panel is labelled by it. */
export function AlertDialogTitle(props: AlertDialogTitleProps) {
	return (
		<Sdk.AlertDialogTitle
			{...omit(props, 'styles')}
			{...withStyleX(() => dialogStyle().title(props.styles), props)}
		/>
	)
}

type AlertDialogDescriptionOwn = {
	/** StyleX overrides for the description, composed after Glaze's. */
	styles?: StyleArg
}

export type AlertDialogDescriptionProps = Omit<
	ComponentProps<typeof Sdk.AlertDialogDescription>,
	keyof AlertDialogDescriptionOwn
> &
	AlertDialogDescriptionOwn

/** What agreeing does (a `p`); the panel is described by it. */
export function AlertDialogDescription(props: AlertDialogDescriptionProps) {
	return (
		<Sdk.AlertDialogDescription
			{...omit(props, 'styles')}
			{...withStyleX(() => dialogStyle().description(props.styles), props)}
		/>
	)
}
