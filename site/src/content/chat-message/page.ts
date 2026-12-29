import type { DocPageData } from '../types'

import Append from './examples/append'
import append from './examples/append.tsx?code'
import Attachments from './examples/attachments'
import attachments from './examples/attachments.tsx?code'
import Conversation from './examples/conversation'
import conversation from './examples/conversation.tsx?code'
import Roles from './examples/roles'
import roles from './examples/roles.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Conversation',
			text: 'Hover a message to reveal its timestamp and actions. Messages already in the transcript when it first renders pass `entrance={false}`, so loaded history appears settled.',
			example: { Component: Conversation, code: conversation },
		},
		{
			title: 'Roles',
			text: '`from="user"` is a right-aligned accent bubble; `from="assistant"` is flush-left plain text with no background.',
			example: { Component: Roles, code: roles },
		},
		{
			title: 'Attachments',
			text: "`files` takes `File`s from the composer and `{ url, mediaType, filename? }` objects (the AI SDK's file part) in one list. A remote image shows from its URL; any other remote type gets the document glyph.",
			example: { Component: Attachments, code: attachments },
		},
		{
			title: 'New messages',
			text: 'A message added after the first render rises in from the side it belongs to.',
			example: { Component: Append, code: append },
		},
	],
	design: `- A message enters from opacity 0, 8px down and scale 0.96 on the moderate spring, growing from bottom-right for the user and bottom-left for the assistant, so each appears to come from its own side.
- Messages present at first render skip the entrance with \`entrance={false}\`. Layout motion (earlier messages gliding up when one is appended) starts only once a message has entered, so a width change on load never slides a bubble sideways.
- The user bubble is filled with \`color-mix(in oklab, accent, background 45%)\`; the assistant reply has no background at all.
- \`text-wrap: pretty\` applies to user bubbles only: on a streamed reply it would re-balance the last lines on every chunk and move earlier words.
- The meta row (timestamp and actions) is always rendered, so it reserves its height and the gap between messages never shifts. It fades in over 150ms on hover or focus-within, and stays visible on touch.
- Timestamps are for user messages only and use tabular figures; assistant replies show their actions alone.
- Messages cap at 80% of the column. Attachments are square thumbnails (64px by default) above the bubble, toward the message's side; an attachment-only message drops the bubble.`,
	api: [
		{
			name: 'ChatMessage',
			description: 'A `<div>`; native attributes and handlers land on it.',
			props: [
				{
					name: 'from',
					type: "'user' | 'assistant'",
					description:
						'Who sent the message: a right-aligned accent bubble, or left-aligned plain text. Also sets the entrance origin.',
				},
				{
					name: 'children',
					type: 'JSX.Element',
					description:
						'The message body. Omitted, the bubble is dropped and only the attachments show.',
				},
				{
					name: 'time',
					type: 'JSX.Element',
					description:
						'Timestamp in the hover-revealed meta row, pre-formatted. User messages only.',
				},
				{
					name: 'actions',
					type: 'JSX.Element',
					description:
						'Icon-only buttons (copy, edit, regenerate) in the meta row.',
				},
				{
					name: 'files',
					type: '(File | { url, mediaType, filename? })[]',
					description:
						'Attachments as square thumbnails above the bubble. Images are cropped to fill; PDFs render their first page.',
				},
				{
					name: 'thumbnailSize',
					type: 'number',
					default: '64',
					description: 'Side of each attachment thumbnail in pixels.',
				},
				{
					name: 'entrance',
					type: 'boolean',
					default: 'true',
					description:
						'Whether the message plays its entrance. `false` for messages already in the transcript when it first renders. Read at mount.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the density step; omitted, the message follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides on the root, composed after Glaze's.",
				},
			],
		},
	],
}

export default page
