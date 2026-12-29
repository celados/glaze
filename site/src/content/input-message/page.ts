import type { DocPageData } from '../types'

import Attachments from './examples/attachments'
import attachments from './examples/attachments.tsx?code'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import LeftSlot from './examples/left-slot'
import leftSlot from './examples/left-slot.tsx?code'
import Queue from './examples/queue'
import queue from './examples/queue.tsx?code'
import RightSlot from './examples/right-slot'
import rightSlot from './examples/right-slot.tsx?code'
import SendHandler from './examples/send-handler'
import sendHandler from './examples/send-handler.tsx?code'
import Suggestions from './examples/suggestions'
import suggestions from './examples/suggestions.tsx?code'
import { playground } from './playground'

const page: DocPageData = {
	intro:
		"The field is UI SDK's Textarea, growing with its content; the composer around it adds send, stop and queue, attachments, history and suggested prompts.",
	sections: [
		{ title: 'Playground', playground },
		{
			title: 'Basic',
			text: 'Enter sends, Shift+Enter adds a line, and the composer empties itself after `onSend`. With `history`, ArrowUp on the first line brings back what was sent; ArrowDown on the last line walks forward to the draft.',
			example: { Component: Basic, code: basic, stage: { minHeight: 280 } },
		},
		{
			title: 'Suggestions',
			text: '`placeholderSuggestion` shows a prompt with a Tab keycap while the field is empty; Tab fills it in without sending. `suggestions` lists prompts under the action bar: ArrowDown moves a highlight into the list while focus stays in the field, Enter or a click fills the prompt.',
			example: {
				Component: Suggestions,
				code: suggestions,
				stage: { minHeight: 360 },
			},
		},
		{
			title: 'Attachments',
			text: 'Attachments are on once `files`, `defaultFiles` or `onFilesChange` is given; this composer already holds an image and a PDF, and sending moves them into the message. The card takes drops and file pastes, and a slot function receives `openFilePicker`. Unaccepted types and duplicates never arrive.',
			example: {
				Component: Attachments,
				code: attachments,
				stage: { padding: 'compact', height: 440, align: 'bottom' },
			},
		},
		{
			title: 'Queued messages',
			text: 'While `status` is `streaming`, an empty draft turns the send button into Stop and a draft joins the queue. When the reply ends (`status` back to `idle` or `ready`), the head of the queue is sent through `onSend`. Here a reply is mid-think with 3 messages queued, the first carrying files. Rows edit back into the field with Enter or F2, leave with Delete, and move with Alt+Arrow or a drag.',
			example: {
				Component: Queue,
				code: queue,
				stage: { padding: 'compact', height: 440, align: 'bottom' },
			},
		},
		{
			title: 'Left Slot Only',
			text: '`leftSlot` takes the bottom-left corner of the action bar.',
			example: {
				Component: LeftSlot,
				code: leftSlot,
				stage: { minHeight: 280 },
			},
		},
		{
			title: 'Right Slot Only',
			text: '`rightSlot` renders before the send button.',
			example: {
				Component: RightSlot,
				code: rightSlot,
				stage: { minHeight: 280 },
			},
		},
		{
			title: 'Send Handler',
			text: '`onSend` receives the trimmed text and files, then details: why it was sent (`submit-key`, `send-press`, `queue-dispatch`, `steer`) and `cancel()`, which keeps the draft. Here a draft starting with *Keep* stays put.',
			example: {
				Component: SendHandler,
				code: sendHandler,
				stage: { minHeight: 280 },
			},
		},
		{
			title: 'Disabled',
			text: '`disabled` turns off the field, the send button and drops.',
			example: {
				Component: Disabled,
				code: disabled,
				stage: { minHeight: 280 },
			},
		},
	],
	design: `- The field grows between \`minRows\` and \`maxRows\` and only scrolls past the maximum.
- Enter sends and Shift+Enter adds a line; a keydown during IME composition never sends, so committing Japanese or Chinese input is safe.
- The composer sits one surface above its region. Its edge is the shadow's 1px hairline recolored in place: drag-over in the focus-ring color, then focus at 20% foreground, then hover in the border color. The 1px drop layer stays, so the lift never flickers and the stroke never thickens.
- Only drags that carry files react; the placeholder then reads "Drop files here to add to chat".
- The attachment, queue and suggestion regions open and close on the moderate spring to a measured height; the suggestions leave by height alone, with no fade.
- The send button is Stop while busy with an empty draft and an arrow otherwise: Send and Queue share the arrow, so only Stop ⇄ arrow animates. \`error\` holds the queue, so a failed reply never sends the next message; clearing it releases them in order. A polite live region announces "Message sent." and how many are still queued.
- History recall is readline-style: ArrowUp only with the caret on the first line, ArrowDown on the last; the draft in progress is kept and restored.
- The suggestion placeholder is a real overlay, so the Tab keycap sits inline after the text, set in the field's own type so it lands where typed text will.
- The suggestions are a listbox that never takes focus: the highlight is tracked with \`aria-activedescendant\` and shares the pointer's sliding hover fill.`,
	api: [
		{
			name: 'InputMessage',
			sdk: 'textarea',
			description:
				"UI SDK's Textarea props, verbatim, land on the field (`value`, `defaultValue`, `onValueChange`, `placeholder`, `disabled`, `name`, `aria-*`). `rows`, `autoResize` and `onSubmit` are the composer's.",
			props: [
				{
					name: 'onSend',
					type: '(message: { text, files, tokens? }, details) => void',
					description:
						'Runs before the composer empties: Enter, the send button, a queued message dispatching (`details.queuedId`) or a steer. `details.cancel()` keeps the draft.',
				},
				{
					name: 'placeholder',
					type: 'string',
					default: "'Ask me anything…'",
					description: 'Re-defaulted.',
				},
				{
					name: 'leftSlot',
					type: 'JSX.Element | (context) => JSX.Element',
					description:
						'Bottom-left actions; a function receives `{ openFilePicker, files }`.',
				},
				{
					name: 'rightSlot',
					type: 'JSX.Element | (context) => JSX.Element',
					description: 'Bottom-right actions, before the send button.',
				},
				{
					name: 'minRows',
					type: 'number',
					default: '1',
					description: 'Rows shown before the field grows.',
				},
				{
					name: 'maxRows',
					type: 'number',
					default: '8',
					description: 'Rows the field grows to before it scrolls.',
				},
				{
					name: 'clickToFocus',
					type: 'boolean',
					default: 'true',
					description: "A press on the card's empty area focuses the field.",
				},
				{
					name: 'files / defaultFiles',
					type: 'File[]',
					description:
						'The attached files, controlled or uncontrolled. Either one, or `onFilesChange`, turns attachments on.',
				},
				{
					name: 'onFilesChange',
					type: '(files: File[], details) => void',
					description:
						'Runs before files are added (picker, drop, paste) or removed.',
				},
				{
					name: 'accept',
					type: 'string',
					default: "'image/png,image/jpeg,application/pdf'",
					description: 'Accepted types; an empty string takes any file.',
				},
				{
					name: 'maxFiles',
					type: 'number',
					description: 'Most files; extra ones are rejected.',
				},
				{
					name: 'filePreviewSize',
					type: 'number',
					default: '80',
					description: 'Side of each preview tile in pixels.',
				},
				{
					name: 'status',
					type: "'idle' | 'streaming' | 'submitted' | 'ready' | 'error'",
					description:
						"The assistant's state; the AI SDK's `useChat` status passes straight through. Busy turns the send button into Stop or Queue; back to `idle` or `ready` sends the head of the queue; `error` holds it.",
				},
				{
					name: 'onStop',
					type: '(details) => void',
					description:
						'Runs on the Stop button. The app halts the reply and sets `status`.',
				},
				{
					name: 'queue / defaultQueue',
					type: 'QueuedMessage[]',
					description:
						'The queued messages, `{ id, text, files }`. The queue is on with `status` and one of `queue`, `defaultQueue`, `onQueueChange`.',
				},
				{
					name: 'onQueueChange',
					type: '(queue, details) => void',
					description:
						'Runs before the queue changes (enqueue, edit, remove, move, drag, dispatch, steer); `details.cancel()` keeps it.',
				},
				{
					name: 'showQueue',
					type: 'boolean',
					default: 'true',
					description:
						'Render the built-in queue rows. `false` keeps the queue and its dispatch, and leaves the rows to the app.',
				},
				{
					name: 'steer',
					type: 'boolean',
					default: 'false',
					description:
						'While streaming, Cmd/Ctrl+Enter sends the draft into the running reply, and each queued row gets a Send now button.',
				},
				{
					name: 'history',
					type: 'string[]',
					description:
						'Sent messages, oldest first, for ArrowUp and ArrowDown recall.',
				},
				{
					name: 'placeholderSuggestion',
					type: 'string',
					description:
						'A prompt shown in place of the placeholder with a Tab keycap; Tab fills it in.',
				},
				{
					name: 'suggestions',
					type: 'string[]',
					description:
						'Prompts listed under the action bar while the field is empty.',
				},
				{
					name: 'triggers',
					type: 'TriggerDefinition[]',
					description:
						"Mentions and commands: UI SDK's trigger definitions. The field becomes a token editor with a `TriggerMenu` at the caret, and `onSend` also receives `tokens`. Read once, at mount.",
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the density step for the whole composer; omitted, the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides on the card, composed after Glaze's.",
				},
				{
					name: 'sendLabel, stopLabel, queueLabel, …',
					type: 'string',
					description:
						"Every visible and announced string (`'Send'`, `'Stop'`, `'Queue message'`, the drop label, the list names) can be replaced for another language.",
				},
			],
		},
	],
}

export default page
