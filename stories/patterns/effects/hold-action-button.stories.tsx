import type { Meta } from 'storybook-solidjs-vite'

import { HoldActionButtonPreview } from '../../previews/action-controls-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Hold Action Button' } satisfies Meta

export default meta

/** Source-derived interactive action control. */
export const Default = previewStory(() => <HoldActionButtonPreview />)

/** In a narrow (~220px) container the control shrinks with it. */
export const Narrow = previewStory(() => (
	<HoldActionButtonPreview width={220} />
))

/** In a wide (~420px) container the control stretches to fill it. */
export const Wide = previewStory(() => <HoldActionButtonPreview width={420} />)
