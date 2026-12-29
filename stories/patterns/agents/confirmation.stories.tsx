import type { Meta } from 'storybook-solidjs-vite'

import { ConfirmationPreview } from '../../previews/agents-code-preview'
import { previewStory } from '../../previews/preview-story'

const meta = { title: 'Patterns/Agents/Confirmation' } satisfies Meta

export default meta

/** A tool-approval card: Approve or Deny, then the answer in the same slot. */
export const Default = previewStory(() => <ConfirmationPreview />)

export const Approved = previewStory(() => <ConfirmationPreview />, {
	flags: ['approved'],
})

export const Denied = previewStory(() => <ConfirmationPreview />, {
	flags: ['denied'],
})
