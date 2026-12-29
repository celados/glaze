import type { Meta } from 'storybook-solidjs-vite'

import { TodoListPreview } from '../../previews/agents-chat-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/Todo List' } satisfies Meta

export default meta

/**
 * A collapsible agent task plan with live progress rings, completion marks,
 * stable streaming rows and bounded following.
 */
export const Default = previewStory(() => <TodoListPreview />)
