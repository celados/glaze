import type { Meta } from 'storybook-solidjs-vite'

import { CodeBlockPreview } from '../../previews/agents-code-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/Code Block' } satisfies Meta

export default meta

/** Code with a file name header and a copy button. */
export const Default = previewStory(() => <CodeBlockPreview />)

export const LineNumbers = previewStory(() => <CodeBlockPreview />, {
	flags: ['numbers'],
})

/** Pre-highlighted markup in place of the plain code; copy still copies `code`. */
export const Highlighted = previewStory(() => <CodeBlockPreview />, {
	flags: ['highlighted'],
})

/** Without a header the copy button floats over the top right corner. */
export const NoHeader = previewStory(() => <CodeBlockPreview />, {
	name: 'No header',
	flags: ['bare'],
})

/** A capped body scrolls in the ScrollArea. */
export const MaxHeight = previewStory(() => <CodeBlockPreview />, {
	name: 'Max height',
	flags: ['long'],
})
