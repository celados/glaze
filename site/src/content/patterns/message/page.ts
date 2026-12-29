import source0 from '~/patterns/agents/message.tsx?pattern'

import type { DocPageData } from '../../types'

import Conversation from './examples/conversation'
import conversationCode from './examples/conversation.tsx?code'
import ShowMore from './examples/show-more'
import showMoreCode from './examples/show-more.tsx?code'
import Variants from './examples/variants'
import variantsCode from './examples/variants.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Conversation',
			text: `\`Message\` is an \`article\` named for its sender (\`from\`: \`user\` or \`assistant\`); the user's rows sit at the end. Inside it, \`MessageAvatar\` (or \`DefaultMessageAvatar\`), then \`MessageContent\` with an optional \`MessageHeader\` and \`MessageFooter\` around a \`MessageBubble\`. \`MessageTyping\` holds the place while a reply is being prepared, and a follow-up from the same sender keeps the column with \`<MessageAvatar placeholder />\`. \`MessageGroup\` spaces rows (\`compact\` or \`default\`); in a live transcript the group goes inside \`MessageScroller\`.`,
			example: {
				Component: Conversation,
				code: conversationCode,
				replay: true,
			},
		},
		{
			title: 'Bubble variants',
			text: `\`MessageBubble\` takes \`variant\`: \`solid\`, \`soft\` (the default), \`tint\`, \`outline\`, \`danger\` or \`ghost\`. It reads its side from the enclosing \`Message\`; \`align\` sets it for a bubble on its own. \`MessageBubbleGroup\` stacks consecutive bubbles.`,
			example: { Component: Variants, code: variantsCode },
		},
		{
			title: 'Show more',
			text: `\`MessageBubbleCollapsible\` clamps a long message to \`collapsedLines\` (2 to 6, default 4) and fades it at the cut; its toggle releases the clamp. \`open\` / \`defaultOpen\` / \`onOpenChange\`, \`moreLabel\` and \`lessLabel\`.`,
			example: { Component: ShowMore, code: showMoreCode },
		},
	],
	design: `- A row pops in from its sender's corner (opacity, 8px rise and 0.95 scale on a spring) only when \`animateIn\` is set, so a transcript loaded from history appears still.
- The bubble's surface is a layer behind the text: it pops once on mount and then springs to the content's size as text streams in, so the bubble grows smoothly instead of jumping per token. Reduced motion sets the size directly.
- Show more is a line clamp, not a Collapsible: the first lines are the summary and never hide. The toggle is UI SDK's Button with \`aria-expanded\` and \`aria-controls\` on the text.
- The avatar is UI SDK's Avatar with Glaze's avatar look; its fallback holds the sender glyph.`,
	source: source0,
}

export default page
