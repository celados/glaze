import type { Meta } from 'storybook-solidjs-vite'

import { MessageScrollerPreview } from '../../previews/agents-code-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/Message Scroller' } satisfies Meta

export default meta

/** Follows the end while streaming, lets go when the reader scrolls up, and offers a jump back. */
export const Default = previewStory(() => <MessageScrollerPreview />)

/** A new user turn glides to the top and its reply grows beneath it. */
export const AnchoredTurns = previewStory(() => <MessageScrollerPreview />, {
	name: 'Anchored turns',
	flags: ['anchor'],
})
