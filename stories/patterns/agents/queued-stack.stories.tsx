import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { QueuedStackPreview } from '../../previews/queued-stack-preview'

const meta = { title: 'Patterns/Agents/Queued Stack' } satisfies Meta

export default meta

/**
 * A Sonner-style stack of queued messages floating above a streaming composer:
 * collapsed it peeks, hover or focus fans it into a list, a drag reorders, and
 * each card edits, removes or sends now.
 */
export const Default = previewStory(() => <QueuedStackPreview />)

/** Without `onSteer` the cards have no Send now. */
export const WithoutSendNow = previewStory(() => <QueuedStackPreview />, {
	name: 'Without Send now',
	flags: ['no-steer'],
})

/** Every label through its label prop or formatter (French). */
export const Localized = previewStory(() => <QueuedStackPreview />, {
	flags: ['localized'],
})

/**
 * A 12-message queue: the expanded fan caps to the space above the composer
 * and scrolls inside a Glaze `ScrollArea`, keeping every card's actions
 * reachable.
 */
export const LongQueue = previewStory(() => <QueuedStackPreview />, {
	name: 'Long queue',
	flags: ['long'],
})
