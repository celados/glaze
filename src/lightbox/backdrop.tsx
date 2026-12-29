import type { JSX } from '@solidjs/web'

import { omit, Show } from 'solid-js'

import { useLightboxContext } from './context'
import { LightboxBackdropDataAttributes } from './lightbox-data-attributes'
import { callHandler, callUserRef, OnUnmount, styleObject } from './part-utils'
import { useLightboxPortalContext } from './portal'

type LightboxBackdropProps = JSX.IntrinsicElements['div']

/**
 * Visual backdrop behind the Lightbox content. Equivalent in role to the
 * native `<dialog>::backdrop` pseudo-element, but rendered as an explicit
 * element so consumers can style it freely (size, color, blur, opacity
 * transitions).
 *
 * Place inside `LightboxPortal` (typically as a sibling of `LightboxContent`).
 *
 * Registers itself in the Root's `backdropElementRef` so the pull-to-dismiss
 * gesture (driven by `LightboxContent`) can drive it during a drag. The
 * gesture sets `data-pulling` on the backdrop for the duration of the drag and
 * exposes `--lightbox-pull-progress` (0 at rest, 1 at the dismiss threshold);
 * on release it publishes `--lightbox-pull-snap-duration` /
 * `--lightbox-pull-snap-easing` so the backdrop springs back on the same curve
 * as the item.
 *
 * Clicking the backdrop closes the lightbox, matching native dialog backdrop
 * click behavior. By default it mounts only while the lightbox is mounted
 * (open or mid-close-animation); with `LightboxPortal keepMounted` it stays in
 * the DOM while closed but is inert / non-interactive.
 */
function LightboxBackdrop(props: LightboxBackdropProps): JSX.Element {
	const ctx = useLightboxContext()
	const portal = useLightboxPortalContext()
	const others = omit(props, 'ref', 'onClick', 'style')

	const present = () => ctx.mounted() || portal.keepMounted()
	const parked = () => portal.keepMounted() && !ctx.mounted()

	const handleClick = (
		event: MouseEvent & { currentTarget: HTMLDivElement },
	) => {
		callHandler(props.onClick, event)
		if (event.defaultPrevented) return
		if (!ctx.mounted()) return
		// Backdrop click is a pointer interaction: don't force a focus ring on
		// the trigger that regains focus.
		ctx.setOpen(false, { focusVisible: false })
	}

	const hostStyle = (): JSX.CSSProperties => ({
		...styleObject(props.style),
		// Hidden during VT pre-mount and while parked with keepMounted so a fixed
		// full-viewport scrim never paints or intercepts input when the lightbox
		// is closed.
		...(ctx.preparing() || parked() ? { visibility: 'hidden' } : null),
		...(parked() ? { 'pointer-events': 'none' } : null),
	})

	return (
		<Show when={present()}>
			<OnUnmount run={() => (ctx.backdropElementRef.current = null)} />
			<div
				ref={(node) => {
					ctx.backdropElementRef.current = node
					callUserRef(props.ref, node)
				}}
				aria-hidden="true"
				inert={parked() ? true : undefined}
				{...others}
				{...{ [LightboxBackdropDataAttributes.backdrop]: '' }}
				{...{
					[LightboxBackdropDataAttributes.open]: ctx.open() ? '' : undefined,
				}}
				{...{
					[LightboxBackdropDataAttributes.closed]: ctx.open() ? undefined : '',
				}}
				style={hostStyle()}
				onClick={handleClick}
			/>
		</Show>
	)
}

export { LightboxBackdrop }
export type { LightboxBackdropProps }
