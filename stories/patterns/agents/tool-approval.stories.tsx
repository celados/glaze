import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import { ToolApprovalPreview } from '../../previews/tool-approval-preview'

const meta = { title: 'Patterns/Agents/Tool Approval' } satisfies Meta

export default meta

/** Permission requests with parameters, approval lifecycle and rejection. */
export const Default = previewStory(() => <ToolApprovalPreview />)
