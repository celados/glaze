import type { JSX } from '@solidjs/web'

import { omit, onSettled } from 'solid-js'

import { LightboxThumbnailStripDataAttributes } from './lightbox-data-attributes'
import {
	LightboxThumbnailGroup,
	type LightboxThumbnailGroupProps,
} from './thumbnail-group'
import { useLightboxThumbnailStripContext } from './thumbnail-strip-context'

export interface LightboxThumbnailStripTrackProps extends LightboxThumbnailGroupProps {}

/**
 * Linked tablist track for `Lightbox.ThumbnailStrip`.
 *
 * A `ThumbnailGroup` that registers as the ScrollTimeline transform target.
 * The parent ThumbnailStrip writes midline `padding-inline`, travel CSS var, and the
 * link animation. Flex, gap, and thumb sizing stay consumer CSS.
 */
export function LightboxThumbnailStripTrack(
	props: LightboxThumbnailStripTrackProps,
): JSX.Element {
	const { registerTrack } = useLightboxThumbnailStripContext()
	const rest = omit(props, 'ref')
	onSettled(() => () => registerTrack(null))

	return (
		<LightboxThumbnailGroup
			{...rest}
			{...{ [LightboxThumbnailStripDataAttributes.track]: '' }}
			ref={(node) => {
				registerTrack(node)
				props.ref?.(node)
			}}
		/>
	)
}
