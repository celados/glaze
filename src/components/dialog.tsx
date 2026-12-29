import type { StyleXStyles } from '@stylexjs/stylex'

import * as Sdk from '@ui-sdk/solid/dialog'
import {
	createSignal,
	DEV,
	omit,
	onSettled,
	Show,
	type ComponentProps,
} from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { DialogStyleOptions } from '../stylex/dialog'

import { DialogScope } from '../primitives/dialog-scope'
import { withStyleX } from '../stylex/compose'
import { dialogStyle, dialogStyleList } from '../stylex/dialog'
import { surfaceLevel } from '../stylex/surface'
import { IconX } from './icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from './scroll-area'
import { SurfaceContent, useSurface } from './surface'

// The Fluid dialog on UI SDK's Dialog (docs/ui-sdk-migration/components/dialog.md).
// UI SDK owns the trigger wiring, modality (an inert page, scroll lock and a
// focus trap with `modal`, the default), dismissal (Escape, an outside press),
// focus (into the panel on open, back to the trigger on close), naming (title
// and description), nesting, the sheet presentation and presence (the panel
// mounts while open and stays through its exit). Glaze adds the look: the
// centered raised panel, the scrim, the scrolling body and the enter and exit,
// in CSS. Built from public layers only: `primitives/dialog`, `stylex/dialog`
// and the ScrollArea and surface components.

export {
	createDialogController,
	type DialogContentState,
	type DialogController,
	type DialogDismissAttemptDetails,
	type DialogDismissReason,
	type DialogFinalFocus,
	type DialogInitialFocus,
	type DialogOpenChangeDetails,
	type DialogOpenChangeReason,
	type DialogPayloadChangeReason,
	type DialogTriggerState,
} from '@ui-sdk/solid/dialog'

export type DialogProps = ComponentProps<typeof Sdk.Dialog>

/**
 * A window over the page for a focused task. UI SDK's `Dialog`, unchanged:
 * `open` / `defaultOpen` / `onOpenChange(open, details)`, `modal` (`true` by
 * default: the page is inert and does not scroll; `'trap-focus'`; `false`),
 * `dismissible` / `onDismissAttempt`, `closeOnOutsidePress`, `presentation`
 * (`'sheet'`, or `'auto'` on a small touch screen), `persistentElements`, and
 * `controller` (`createDialogController()`) to open, close or read it from
 * anywhere.
 */
export function Dialog(props: DialogProps) {
	return <Sdk.Dialog {...props} />
}

export type DialogTriggerProps = ComponentProps<typeof Sdk.DialogTrigger>

/**
 * The button that opens the dialog; compose a Glaze button through
 * function-form `render` (`render={(props) => <button {...props} {...button()}
 * />}`). A trigger outside the dialog connects with `controller` and may carry
 * a `payload` for the content.
 */
export function DialogTrigger(props: DialogTriggerProps) {
	return <Sdk.DialogTrigger {...props} />
}

export type DialogCloseProps = ComponentProps<typeof Sdk.DialogClose>

/**
 * A button that closes the dialog (reason `close-press`), reporting its `value`
 * as the `returnValue`; an `action` returning a Promise keeps the dialog open
 * and the button pending until it settles.
 */
export function DialogClose(props: DialogCloseProps) {
	return <Sdk.DialogClose {...props} />
}

type DialogBackdropOwn = {
	/** StyleX overrides for the scrim, composed after Glaze's. */
	styles?: StyleArg
}

export type DialogBackdropProps = Omit<
	ComponentProps<typeof Sdk.DialogBackdrop>,
	keyof DialogBackdropOwn
> &
	DialogBackdropOwn

/**
 * The scrim behind a modal dialog: it covers the page and fades in and out with
 * the panel. Leave it out for a non-modal dialog (`modal={false}`).
 */
export function DialogBackdrop(props: DialogBackdropProps) {
	const rest = omit(props, 'styles', 'class', 'style')
	return (
		<Sdk.DialogBackdrop
			{...rest}
			{...withStyleX(() => dialogStyle().backdrop(props.styles), props)}
		/>
	)
}

type DialogContentOwn = {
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
	 * The ✕ in the panel's top end corner, a `DialogClose` (reason
	 * `close-press`). Pass `false` when the content has its own way out (a
	 * command palette that closes on Escape and on a pick) or draws its own ✕:
	 * a development build warns when the body holds another ✕ (an icon-only
	 * `DialogClose`, unnamed or named as `closeLabel`).
	 *
	 * @default true
	 */
	closeButton?: boolean
	/**
	 * The ✕'s accessible name.
	 *
	 * @default 'Close'
	 */
	closeLabel?: string
	/**
	 * Styles for the panel (the dialog element); dynamic recipes work (give
	 * `style` as an object or a function returning one). Key layout on
	 * `data-presentation` (`dialog` or `sheet`) when it should differ, and leave
	 * a sheet's movement to UI SDK.
	 */
	styles?: StyleArg
}

/**
 * UI SDK's content props verbatim (`initialFocus`, `finalFocus`, `container`,
 * `keepMounted`, `render`, every native attribute and handler of the panel),
 * plus Glaze's style props.
 */
export type DialogContentProps<Payload = unknown> = Omit<
	ComponentProps<typeof Sdk.DialogContent<Payload>>,
	keyof DialogContentOwn
> &
	DialogContentOwn

// Dev only: the built-in ✕ sits beside the body, so a DialogClose of this
// dialog's own body that is another ✕ shows two, the shape dialogs written
// before `closeButton` drew themselves. Another ✕ is icon-only (no text) and
// either unnamed or named as the built-in one (`closeLabel`). A text close
// (Cancel, Done) is an answer, and an icon-only close named for something
// else (Save and close) is its own action: neither is a duplicate. A nested
// dialog's closes (its own ✕ included) belong to that dialog. Content the
// body mounts later (a step, a lazy section) is watched while the dialog is
// open; a production build carries none of it.
const contentSlot = '[data-slot="dialog-content"]'
function nameOf(element: HTMLElement) {
	const ids = element.getAttribute('aria-labelledby')
	const named = ids
		? ids
				.split(/\s+/)
				.map((id) => element.ownerDocument.getElementById(id)?.textContent)
				.join(' ')
		: (element.getAttribute('aria-label') ?? element.getAttribute('title'))
	return named?.trim().toLowerCase() ?? ''
}
function watchSecondClose(viewport: HTMLElement, closeLabel: string) {
	const panel = viewport.closest(contentSlot)
	const label = closeLabel.trim().toLowerCase()
	const isSecond = (close: HTMLElement) => {
		if (close.closest(contentSlot) !== panel) return false
		if (close.textContent?.trim()) return false
		const name = nameOf(close)
		return !name || name === label
	}
	const scan = () => {
		const second = [
			...viewport.querySelectorAll<HTMLElement>('[data-slot="dialog-close"]'),
		].find(isSecond)
		if (!second) return false
		// eslint-disable-next-line no-console -- a dev hint about a misconfigured dialog
		console.warn(
			'[glaze] DialogContent draws its own close ✕ (closeButton defaults to ' +
				'true), and its content has another ✕ (an icon-only DialogClose ' +
				'named as the built-in one, or unnamed): the dialog shows two. ' +
				'Remove yours, or pass closeButton={false} to keep it.',
			second,
		)
		return true
	}
	if (scan()) return undefined
	const observer = new MutationObserver(() => {
		if (scan()) observer.disconnect()
	})
	observer.observe(viewport, { childList: true, subtree: true })
	return () => observer.disconnect()
}

/**
 * The panel: a raised surface four levels above the one it opens on, centered
 * in the viewport, with a padded body that scrolls inside it and the Fluid
 * enter and exit (a fade, a small rise and scale on the `slow` spring) in CSS.
 * Popovers and menus opened inside land on the panel's surface level. A ✕ in
 * the top end corner closes it (`closeButton={false}` drops it).
 * `children` may be a function of the content state (its `payload`). As a sheet
 * it spans the bottom of the screen and UI SDK moves and swipes it.
 */
export function DialogContent<Payload = unknown>(
	props: DialogContentProps<Payload>,
) {
	const rest = omit(
		props,
		'contentStyles',
		'size',
		'width',
		'closeButton',
		'closeLabel',
		'styles',
		'class',
		'style',
		'children',
	)
	const level = surfaceLevel(useSurface() + 4)
	const options = () => ({ size: props.size, width: props.width, level })
	const list = () => dialogStyleList(options())
	const body = (state: Sdk.DialogContentState<Payload>) => {
		// A body of text only makes the viewport a tab stop (UI SDK), so keyboard
		// users can scroll it: a region named as the dialog is (the app's
		// `aria-label` / `aria-labelledby`, else the title inside it).
		let viewport: HTMLDivElement | undefined
		const [named, setNamed] = createSignal<string>()
		onSettled(() => {
			const unwatch =
				DEV && viewport && (props.closeButton ?? true)
					? watchSecondClose(viewport, props.closeLabel ?? 'Close')
					: undefined
			const title = viewport?.querySelector('[data-slot="dialog-title"]')
			setNamed(
				title?.id ||
					viewport
						?.closest('[role="dialog"]')
						?.getAttribute('aria-labelledby') ||
					undefined,
			)
			return unwatch
		})
		const label = () => props['aria-label']
		const labelledby = () =>
			props['aria-labelledby'] ?? (label() ? undefined : named())
		return (
			<>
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
							<DialogScope value={true}>
								<SurfaceContent level={level} state={state}>
									{props.children}
								</SurfaceContent>
							</DialogScope>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
				<Show when={props.closeButton ?? true}>
					<Sdk.DialogClose
						aria-label={props.closeLabel ?? 'Close'}
						{...dialogStyle(options()).close()}
					>
						<IconX aria-hidden="true" {...dialogStyle().closeGlyph()} />
					</Sdk.DialogClose>
				</Show>
			</>
		)
	}
	return (
		<Sdk.DialogContent<Payload>
			{...rest}
			{...withStyleX(() => dialogStyle(options()).content(props.styles), props)}
		>
			{(state: Sdk.DialogContentState<Payload>) => body(state)}
		</Sdk.DialogContent>
	)
}

type DialogTitleOwn = {
	/** StyleX overrides for the title, composed after Glaze's. */
	styles?: StyleArg
}

export type DialogTitleProps = Omit<
	ComponentProps<typeof Sdk.DialogTitle>,
	keyof DialogTitleOwn
> &
	DialogTitleOwn

/** Names the dialog (an `h2`); the panel is labelled by it. */
export function DialogTitle(props: DialogTitleProps) {
	return (
		<Sdk.DialogTitle
			{...omit(props, 'styles')}
			{...withStyleX(() => dialogStyle().title(props.styles), props)}
		/>
	)
}

type DialogDescriptionOwn = {
	/** StyleX overrides for the description, composed after Glaze's. */
	styles?: StyleArg
}

export type DialogDescriptionProps = Omit<
	ComponentProps<typeof Sdk.DialogDescription>,
	keyof DialogDescriptionOwn
> &
	DialogDescriptionOwn

/** Describes the dialog (a `p`) while it is rendered. */
export function DialogDescription(props: DialogDescriptionProps) {
	return (
		<Sdk.DialogDescription
			{...omit(props, 'styles')}
			{...withStyleX(() => dialogStyle().description(props.styles), props)}
		/>
	)
}
