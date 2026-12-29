import * as stylex from '@stylexjs/stylex'

import { ImageViewer } from '../../patterns/effects/image-viewer'
import { colors } from '../../src/styles/tokens.stylex'
import { viewerImages } from './image-viewer-images'

const s = stylex.create({
	root: { width: '100%', maxWidth: 640 },
	hint: {
		marginTop: 16,
		marginBottom: 0,
		fontSize: 12,
		color: colors.mutedForeground,
	},
	single: { maxWidth: 280 },
})

export function ImageViewerPreview(props: {
	count?: number
	columns?: number
	aspectRatio?: string
	defaultOpen?: boolean
	label?: string
	portal?: HTMLElement
}) {
	const images = () => viewerImages.slice(0, props.count ?? 3)
	return (
		<div
			data-testid="image-viewer-preview"
			{...stylex.props(s.root, props.count === 1 && s.single)}
		>
			<ImageViewer
				images={images()}
				columns={props.columns}
				aspectRatio={props.aspectRatio}
				label={props.label ?? 'Landscape photographs'}
				container={props.portal}
				defaultValue={props.defaultOpen ? 0 : null}
			/>
			<p {...stylex.props(s.hint)}>
				Open a picture. Arrows or a swipe move through the set; double-tap, +/-
				or the wheel zoom.
			</p>
		</div>
	)
}
