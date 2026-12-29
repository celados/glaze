import type { Meta } from 'storybook-solidjs-vite'

import type { InputMessageDocsArgs } from '../../verification/fluid/docs-data/input-message'

import { inputMessageDocsDefaults } from '../../verification/fluid/docs-data/input-message'
import { previewStory } from '../previews/preview-story'
import {
	InputMessageAttachments,
	InputMessageBasic,
	InputMessageCompact,
	InputMessageDisabled,
	InputMessageHistory,
	InputMessageLeftSlot,
	InputMessageLocalized,
	InputMessageMentions,
	InputMessageMentionsHistory,
	InputMessageMentionsQueue,
	InputMessagePlayground,
	InputMessageQueue,
	InputMessageStatuses,
	InputMessageAnyFile,
	InputMessageRightSlot,
	InputMessageRows,
	InputMessageSteer,
	InputMessageStreaming,
	InputMessageSuggestions,
	InputMessageUncontrolled,
} from './input-message-cases'
import { InputMessageComposed } from './input-message-composed'
import { reviewStory } from './review-stage'

// The InputMessage composer, one story per state
// (stories/fluid/input-message-cases.tsx).
const meta = { title: 'Fluid/Input Message' } satisfies Meta

export default meta

/** FF's playground controls. */
export const Playground = reviewStory<InputMessageDocsArgs>(
	(args) => <InputMessagePlayground {...args} />,
	{
		case: 'input-message-playground',
		args: { ...inputMessageDocsDefaults },
		argTypes: {
			minRows: { control: { type: 'number', min: 1, max: 6 } },
			status: {
				control: 'inline-radio',
				options: ['off', 'idle', 'streaming'],
			},
		},
	},
)
/** Type and send; the composer empties itself after `onSend`. */
export const Basic = reviewStory(() => <InputMessageBasic />, {
	case: 'input-message-basic',
})
/** `defaultValue`; an `onSend` that cancels keeps the draft. */
export const Uncontrolled = reviewStory(() => <InputMessageUncontrolled />, {
	case: 'input-message-uncontrolled',
})
/** The Tab placeholder suggestion and the suggested prompts. */
export const Suggestions = reviewStory<{ refresh: boolean }>(
	(args) => <InputMessageSuggestions refresh={args.refresh} />,
	{
		case: 'input-message-suggestions',
		args: { refresh: false },
	},
)
/** Sent messages on the arrow keys. */
export const History = reviewStory(() => <InputMessageHistory />, {
	case: 'input-message-history',
})
/** Attachments: tiles above the field. */
export const Attachments = reviewStory(() => <InputMessageAttachments />, {
	case: 'input-message-attachments',
})
/** While the assistant streams: Stop. */
export const Streaming = reviewStory(() => <InputMessageStreaming />, {
	case: 'input-message-streaming',
})
/** Glaze: the AI SDK's four statuses; `error` holds the queue. */
export const Statuses = previewStory(() => <InputMessageStatuses />)
/** Glaze: an empty `accept` takes any file. */
export const AnyFile = previewStory(() => <InputMessageAnyFile />)
/** Queued messages: rows above the field, sent when the response ends. */
export const QueuedMessages = reviewStory(() => <InputMessageQueue />, {
	name: 'Queued messages',
	case: 'input-message-queue',
})
/** `steer`: Cmd/Ctrl+Enter sends the draft into the reply; a queued row's Send now sends it. */
export const Steer = reviewStory(() => <InputMessageSteer />, {
	case: 'input-message-steer',
})
/** `triggers`: `@` mentions nodes, groups, devices and apps, `#` loads regions; a choice is a token. */
export const Mentions = reviewStory(() => <InputMessageMentions />, {
	case: 'input-message-mentions',
})
/** Mentions while streaming: a queued message keeps its tokens. */
export const MentionsQueue = reviewStory(() => <InputMessageMentionsQueue />, {
	name: 'Mentions queue',
	case: 'input-message-mentions-queue',
})
/** Mentions with history: ArrowUp recalls a sent message as plain text. */
export const MentionsHistory = reviewStory(
	() => <InputMessageMentionsHistory />,
	{
		name: 'Mentions history',
		case: 'input-message-mentions-history',
	},
)
/** Label props and formatters (French): rows, announcements, drop text. */
export const Localized = reviewStory(() => <InputMessageLocalized />, {
	case: 'input-message-localized',
})
export const LeftSlotOnly = reviewStory(() => <InputMessageLeftSlot />, {
	name: 'Left Slot Only',
	case: 'input-message-left-slot',
})
export const RightSlotOnly = reviewStory(() => <InputMessageRightSlot />, {
	name: 'Right Slot Only',
	case: 'input-message-right-slot',
})
export const Disabled = reviewStory(() => <InputMessageDisabled />, {
	case: 'input-message-disabled',
})
/** `size="compact"`. */
export const Compact = reviewStory(() => <InputMessageCompact />, {
	case: 'input-message-compact',
})
/** `minRows` / `maxRows`. */
export const Rows = reviewStory(() => <InputMessageRows />, {
	case: 'input-message-rows',
})
/** Composed from the layers, beside the pre-bound one. */
export const ComposedFromTheLayers = reviewStory(
	() => <InputMessageComposed />,
	{ name: 'Composed from the layers', case: 'input-message-composed' },
)
