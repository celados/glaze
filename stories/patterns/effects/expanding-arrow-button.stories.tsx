import type { Meta } from 'storybook-solidjs-vite'

import { ExpandingArrowButtonPreview } from '../../previews/action-controls-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Expanding Arrow Button' } satisfies Meta

export default meta

/** Source-derived interactive action control. */
export const Default = previewStory(() => <ExpandingArrowButtonPreview />)

/** In a narrow (~220px) container the control shrinks with it. */
export const Narrow = previewStory(() => (
	<ExpandingArrowButtonPreview width={220} />
))

/** In a wide (~420px) container the control stretches to fill it. */
export const Wide = previewStory(() => (
	<ExpandingArrowButtonPreview width={420} />
))
