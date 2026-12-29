import type { Meta } from 'storybook-solidjs-vite'

import { ButtonStatefulPreview } from '../../previews/button-stateful-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Stateful Button' } satisfies Meta

export default meta

/**
 * Text and status icons trade places through a width spring and letter cascade.
 * Loading blocks interaction while polite live-region semantics announce each
 * state.
 */
export const Default = previewStory(() => <ButtonStatefulPreview />)
