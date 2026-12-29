import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { ChatTurnPattern } from './chat-turn'

// Page-level chat patterns composed from the Fluid chat primitives
// (InputMessage, ChatMessage, ThinkingSteps, ThinkingIndicator,
// AskUserQuestions). Patterns are stories, not components: copy the
// composition and wire it to a real agent. The FF-page compositions (queued
// messages, attachments) are sections of `Fluid/Input Message`.
const meta = { title: 'Patterns/Blocks/Chat' } satisfies Meta

export default meta

/**
 * One agent turn: send, watch the work as ThinkingSteps, answer the agent's
 * clarifying question inline, then a streamed reply. Sending while it streams
 * queues the message; the queue dispatches when the turn ends, Stop ends it.
 */
export const AgentTurn = previewStory(() => <ChatTurnPattern />)
