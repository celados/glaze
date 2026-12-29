import type { DocPageData } from '../types'

import Chat from './examples/chat'
import chat from './examples/chat.tsx?code'
import Finished from './examples/finished'
import finished from './examples/finished.tsx?code'
import Islands from './examples/islands'
import islands from './examples/islands.tsx?code'
import Streaming from './examples/streaming'
import streaming from './examples/streaming.tsx?code'

const page: DocPageData = {
	intro:
		"Markdown rendered in the browser by `@pierre/words`, in Glaze's type. Pass the whole text so far as `text` and `streaming` while it arrives: completed blocks stay put and only the tail is patched, so Solid never diffs the content. The app imports `@celados/glaze/markdown.css` once, next to `reset.css`.",
	sections: [
		{
			title: 'Streaming',
			text: 'While `streaming`, unfinished syntax (an open `**`, a half table) is completed for display, `caret` shows after the last character and `animated` fades new text in.',
			example: { Component: Streaming, code: streaming },
		},
		{
			title: 'Finished',
			text: 'Without `streaming` it renders the text as it is.',
			example: { Component: Finished, code: finished },
		},
		{
			title: 'In a chat message',
			text: 'An assistant reply is a `Markdown` inside an assistant `ChatMessage`. `size="compact"` sets 12px type for dense surfaces such as a chat panel.',
			example: { Component: Chat, code: chat },
		},
		{
			title: 'Islands',
			text: "A fence named `island-NAME` mounts the component `islands[NAME]` renders, with the fence's JSON as `data()`. It is created once per `id`, so it keeps its state while the text around it, or its own payload, keeps changing. `accepts` can reject it, and `fallback` is the text shown in its place.",
			example: { Component: Islands, code: islands },
		},
		{
			title: 'Server-rendered Markdown',
			text: 'Content the server renders and caches (an article, a changelog) needs no streaming: `renderMarkdown(text)` from `@celados/glaze/primitives/markdown-html` returns a safe HTML string (raw HTML dropped, unsafe URLs rejected). Set it on your own root, which carries the look: `<div {...markdown()} data-markdown="root" innerHTML={html} />`, with `markdown` from `@celados/glaze/stylex/markdown`. That module compiles words when it loads: import it from server code.',
		},
	],
	design: `- Type follows the body step: 13px at a 1.7 line height, 12px in \`compact\` with the same leading. Block gaps are 0.9em and list item gaps 0.4em, so they scale with the type.
- Links take the brand's text color; inline code sits on the muted fill with the mark radius, code blocks on a 45% muted fill with the container radius, in the mono face.
- Headings and bold use the semibold axis of the variable font rather than a heavier weight.
- The caret has zero width, so a blinking caret never changes a line's width or reflows a long code block; its glyph is CSS content and never ends up in copied text.
- New text fades in over 180ms while streaming, only when \`animated\` is on.
- Long words and URLs wrap anywhere instead of overflowing a narrow column.`,
	api: [
		{
			name: 'Markdown',
			description:
				'A `<div data-markdown="root">`; native attributes and handlers land on it. words\' rendering options (`components`, `plugins`, `cjk`, `math`, `allowedHtml`, `urlTransform`, …) pass through.',
			props: [
				{
					name: 'text',
					type: 'string',
					description:
						'The Markdown source: the whole text so far, not the latest chunk.',
				},
				{
					name: 'streaming',
					type: 'boolean',
					description:
						'The text is still arriving: unfinished syntax is completed for display, the caret shows, new text can fade in.',
				},
				{
					name: 'parseIncomplete',
					type: 'boolean',
					default: 'true',
					description: 'Repair unfinished syntax while streaming.',
				},
				{
					name: 'animated',
					type: 'boolean | AnimateOptions',
					default: 'false',
					description: 'Fade in text as it arrives (only while streaming).',
				},
				{
					name: 'caret',
					type: "'block' | 'circle'",
					description: 'A caret after the last character while streaming.',
				},
				{
					name: 'islands',
					type: 'Record<string, MarkdownIsland>',
					description:
						'Components for `island-NAME` fences, keyed by NAME: `{ render(data), accepts?, fallback?, inline?, pending? }`.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					default: "'default'",
					description:
						'`compact` is 12px type instead of 13px, for dense surfaces.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides on the root, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: the content is `text`.',
				},
			],
		},
	],
}

export default page
