import type { Meta } from 'storybook-solidjs-vite'

import { PreviewRailPreview } from '../../previews/preview-rail-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Effects/Preview Rail' } satisfies Meta

export default meta

/** Vertical and horizontal navigation rails with moving ticks and preview cards. */
export const Default = previewStory(() => <PreviewRailPreview />)
