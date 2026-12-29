import type { Meta } from 'storybook-solidjs-vite'

import { ImageViewerPreview } from '../../previews/image-viewer-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Image Viewer' } satisfies Meta

export default meta

/**
 * A thumbnail gallery that opens into a lightbox: the picture flies from its
 * thumbnail to the stage and back. Arrows, Escape, swipe and zoom included.
 */
export const Basic = previewStory(() => <ImageViewerPreview />)

/** Six pictures of different shapes: portrait and landscape crop to the grid. */
export const Gallery = previewStory(() => (
	<ImageViewerPreview count={6} aspectRatio="1 / 1" />
))

/** One picture: no counter or arrows, the caption stays. */
export const SingleImage = previewStory(() => <ImageViewerPreview count={1} />)

/**
 * Opens at the first picture; zoom with +/-, the wheel, pinch or double-tap,
 * then drag to pan.
 */
export const Zoom = previewStory(() => <ImageViewerPreview defaultOpen />)
