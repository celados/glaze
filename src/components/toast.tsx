import * as Sdk from '@ui-sdk/solid/toast'
import { omit, Show, type ComponentProps } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { ToastStyleOptions } from '../stylex/toast'
import type { StatusGlyphStatus } from './status-glyph'

import { withStyleX } from '../stylex/compose'
import { toastStyle } from '../stylex/toast'
import { Spinner } from './spinner'
import { StatusGlyph } from './status-glyph'

// The Fluid toast stack on UI SDK's Toast (docs/ui-sdk-migration/components/toast.md).
// UI SDK owns the queue (`toast()`, `createToaster()`, `toast.promise`,
// updates and dismissal), the timers and their pauses, the announcements
// through its own live regions, the F6 hotkey, Escape, swiping, `maxVisible`
// and the stack's numbers. Glaze adds the look: the region pinned to its
// corner, each toast's design from its data (status glyph, title,
// description, action, cancel, an optional close button) and the stack's
// layout and motion, in CSS. Built from public layers only: `primitives/toast`,
// `stylex/toast` and the StatusGlyph and Spinner components.

export {
	createToaster,
	toast,
	type ToastActionData,
	type ToastData,
	type ToastDismissDetails,
	type ToastDismissReason,
	type Toaster,
	type ToastItem,
	type ToastOptions,
	type ToastType,
} from '@ui-sdk/solid/toast'

type ToastRegionOwn = {
	/**
	 * Adds a close button (an ×) to every toast, named by this text in the page's
	 * language ("Dismiss"). Omitted, toasts close on their timer, a swipe,
	 * Escape, their action or cancel.
	 */
	closeLabel?: string
	/** Pins the toasts to one density step; omitted, the size theme. */
	size?: ToastStyleOptions['size']
	/** StyleX overrides for the region, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * UI SDK's `ToastRegion` props verbatim (`toaster`, `side` (`bottom` by
 * default) and `align` (`end`), `maxVisible` (3), `expanded`, `shortcut`
 * (`F6`), `pauseOnHover` and `pauseOnWindowBlur` (both default to true),
 * `pendingAnnouncement`, `container`, `aria-label` (Notifications), the
 * region's native attributes and handlers), plus Glaze's data and style props.
 * `children` is withheld: each toast's content is its data (`title`,
 * `description`, `type`, `action`, `cancel`); a toast of your own design uses
 * `@ui-sdk/solid/toast`.
 */
export type ToastRegionProps = Omit<
	ComponentProps<typeof Sdk.ToastRegion>,
	keyof ToastRegionOwn | 'children'
> &
	ToastRegionOwn

const glyphs: Partial<Record<Sdk.ToastType, StatusGlyphStatus>> = {
	success: 'success',
	info: 'info',
	warning: 'warning',
	error: 'error',
}

/**
 * Where toasts show: place it once near the app's root (or once per toaster).
 * Each toast is a raised card with its status glyph (a spinner while loading),
 * title, description and buttons; the newest sits in front and the three behind
 * it peek out, fanning out while the pointer or focus is in the stack. A toast
 * enters from its edge, leaves with a fade, and follows a swipe.
 */
export function ToastRegion(props: ToastRegionProps) {
	const rest = omit(props, 'closeLabel', 'size', 'styles', 'class', 'style')
	const look = () => toastStyle({ size: props.size })
	return (
		<Sdk.ToastRegion
			{...rest}
			{...withStyleX(() => look().region(props.styles), props)}
		>
			{(data) => (
				<Sdk.Toast {...look().toast()}>
					<Show when={data.type === 'loading'}>
						<Spinner size={18} label={false} />
					</Show>
					<Show when={data.type && glyphs[data.type]}>
						{(status) => (
							<StatusGlyph
								status={status()}
								strokeClass={look().glyphStroke().class}
								{...look().glyph()}
							/>
						)}
					</Show>
					<div {...look().text()}>
						<Sdk.ToastTitle {...look().title()} />
						<Sdk.ToastDescription {...look().description()} />
					</div>
					<Show when={data.action || data.cancel}>
						<div {...look().actions()}>
							<Show when={data.action}>
								<Sdk.ToastAction {...look().action()} />
							</Show>
							<Show when={data.cancel}>
								<Sdk.ToastClose
									action={data.cancel?.onCancel}
									{...look().cancel()}
								>
									{data.cancel?.label}
								</Sdk.ToastClose>
							</Show>
						</div>
					</Show>
					<Show when={props.closeLabel}>
						<Sdk.ToastClose aria-label={props.closeLabel} {...look().close()}>
							<svg
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								aria-hidden="true"
								{...look().closeGlyph()}
							>
								<path d="M18 6 6 18M6 6l12 12" />
							</svg>
						</Sdk.ToastClose>
					</Show>
				</Sdk.Toast>
			)}
		</Sdk.ToastRegion>
	)
}
