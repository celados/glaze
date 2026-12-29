import type { Meta } from 'storybook-solidjs-vite'

import { FileDiffPreview } from '../../previews/file-diff-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/File Diff' } satisfies Meta

export default meta

/**
 * Streamed file edits with line numbers, syntax highlighting and completion
 * disclosure.
 */
export const Default = previewStory(() => <FileDiffPreview />)
