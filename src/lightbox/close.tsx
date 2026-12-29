import type { JSX } from '@solidjs/web'

import { omit } from 'solid-js'

import { useLightboxContext } from './context'
import { LightboxCloseDataAttributes } from './lightbox-data-attributes'
import { callHandler, callUserRef } from './part-utils'

type LightboxCloseProps = JSX.IntrinsicElements['button']

/**
 * Closes the lightbox when clicked.
 *
 * Ships no `aria-label`: give it visible text or your own localized label.
 */
function LightboxClose(props: LightboxCloseProps): JSX.Element {
	const ctx = useLightboxContext()
	const others = omit(props, 'ref', 'onClick')

	const handleClick = (
		event: MouseEvent & { currentTarget: HTMLButtonElement },
	) => {
		callHandler(props.onClick, event)
		if (event.defaultPrevented) return
		// Keyboard activation of a <button> (Enter/Space) dispatches a click with
		// `detail === 0`; a real pointer click has `detail >= 1`. Show the focus
		// ring on the returned trigger only for keyboard activation.
		ctx.setOpen(false, { focusVisible: event.detail === 0 })
	}

	return (
		<button
			type="button"
			ref={(node) => callUserRef(props.ref, node)}
			{...others}
			{...{ [LightboxCloseDataAttributes.close]: '' }}
			onClick={handleClick}
		/>
	)
}

export { LightboxClose }
export type { LightboxCloseProps }
