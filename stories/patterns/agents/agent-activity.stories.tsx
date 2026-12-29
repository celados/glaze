import type { Meta } from 'storybook-solidjs-vite'

import {
	AgentActivityMixedPreview,
	AgentActivitySearchPreview,
	AgentActivityStepsPreview,
	AgentActivityTextPreview,
	AgentActivityToolsPreview,
	AgentTracePreview,
} from '../../previews/agent-activity-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/Agent Activity' } satisfies Meta

export default meta

/** Streamed activity with completion disclosure and measured following. */
export const Text = previewStory(() => <AgentActivityTextPreview />)

/** Streamed activity with completion disclosure and measured following. */
export const Steps = previewStory(() => <AgentActivityStepsPreview />)

/** Streamed activity with completion disclosure and measured following. */
export const Search = previewStory(() => <AgentActivitySearchPreview />)

/** Streamed activity with completion disclosure and measured following. */
export const Tools = previewStory(() => <AgentActivityToolsPreview />)

/** Streamed activity with completion disclosure and measured following. */
export const Mixed = previewStory(() => <AgentActivityMixedPreview />)

/** Streamed activity with completion disclosure and measured following. */
export const Trace = previewStory(() => <AgentTracePreview />)
