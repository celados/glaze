import type { Meta } from 'storybook-solidjs-vite'

import { ImageGenerationPreview } from '../../previews/image-generation-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/Image Generation' } satisfies Meta

export default meta

/** Dither field, pointer tracking and progressive media reveal. */
export const Default = previewStory(() => <ImageGenerationPreview />)

/** A run that fails after generating: the error status and Try again. */
export const Failed = previewStory(() => <ImageGenerationPreview fail />)
