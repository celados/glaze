import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { TextCascadePreview } from '../../previews/text-previews'

const meta = { title: 'Patterns/Effects/Text Cascade' } satisfies Meta

export default meta

/**
 * Independent letter layers roll through changing phrases with a trailing exit
 * stagger.
 */
export const Default = previewStory(() => <TextCascadePreview />)
