import type { Meta } from 'storybook-solidjs-vite'

import { SlideActionButtonPreview } from '../../previews/action-controls-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Slide Action Button' } satisfies Meta

export default meta

/** Source-derived interactive action control. */
export const Default = previewStory(() => <SlideActionButtonPreview />)

/** In a narrow (~220px) container the control shrinks with it. */
export const Narrow = previewStory(() => (
	<SlideActionButtonPreview width={220} />
))

/** In a wide (~420px) container the control stretches to fill it. */
export const Wide = previewStory(() => <SlideActionButtonPreview width={420} />)
