import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Full from './examples/full'
import full from './examples/full.tsx?code'
import Images from './examples/images'
import images from './examples/images.tsx?code'
import Minimal from './examples/minimal'
import minimal from './examples/minimal.tsx?code'
import Streaming from './examples/streaming'
import StreamingText from './examples/streaming-text'
import streamingText from './examples/streaming-text.tsx?code'
import streaming from './examples/streaming.tsx?code'
import Trace from './examples/trace'
import trace from './examples/trace.tsx?code'

const page: DocPageData = {
	intro:
		"A chain-of-thought display: a collapsible list of steps on a connector line, with source badges, nested details and inline images. The root is UI SDK's Collapsible, which owns the open state, `aria-expanded` and the keys.",
	sections: [
		{
			title: 'Basic',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Minimal',
			text: 'The simplest usage: two dots with no children or extras.',
			example: { Component: Minimal, code: minimal },
		},
		{
			title: 'Streaming',
			text: 'Steps appear in turn as they stream in. A `pending` step renders nothing; flipping it to `active` brings it in with a shimmer, and `complete` settles it.',
			example: { Component: Streaming, code: streaming, replay: true },
		},
		{
			title: 'Streaming Text',
			text: 'Dots with long descriptions that stream in character by character, simulating LLM output.',
			example: { Component: StreamingText, code: streamingText, replay: true },
		},
		{
			title: 'With Images',
			text: 'Steps can include inline images with an optional caption using `ThinkingStepImage`.',
			example: { Component: Images, code: images },
		},
		{
			title: 'Full Example',
			text: 'A 6-step research agent combining sources, details, descriptions, images, and a custom header.',
			example: { Component: Full, code: full, replay: true },
		},
		{
			title: 'Reasoning, tools and plans',
			text: "The same parts cover an agent's whole trace. `running` keeps a list open while the work goes on and closes it when it ends, unless the reader has opened or closed it by hand; `meta` adds a duration or a count, and steps can fail (`error`) or wait their turn (`upcoming`). A step's label carries no link (a styled row takes no `href`).",
			example: { Component: Trace, code: trace },
		},
	],
	design: `- Each step enters in two phases: its space opens on the slow spring to a measured pixel height (never \`auto\`, which overshoots under a scaled ancestor), then its content fades in after 0.08s. Space first, then content.
- A \`pending\` step renders nothing, so flipping statuses is what streams the list in. The \`active\` step's label shimmers.
- The open state is \`open\`, else the reader's last toggle, else \`running\`: a reader who opened or closed the list by hand is never overridden when the work ends.
- The header reserves its semibold width with an invisible copy of the label, takes the weight while open, moves from muted to foreground on hover and open, and turns its chevron 90°.
- The panel stays mounted while closed, so the steps keep their state; its height animates in CSS.
- Each step's icon sits in a fixed 14px column (12px compact) with a 1px connector line from below the icon to the step's bottom; \`isLast\` ends the line.
- Source badges enter with a blur, a scale from 0.85 and a fade, staggered by \`delay\`; images blur in without the scale and carry a 1px inset outline at 10% ink, so screenshots keep an edge in either theme.`,
	api: [
		{
			name: 'ThinkingSteps',
			sdk: 'collapsible',
			props: [
				{
					name: 'running',
					type: 'boolean',
					description:
						'The work is still going: the header shimmers, and the list is open while it runs and closes when it ends, until the reader toggles it. `open` still wins. Leave undefined for a list that only follows `defaultOpen`.',
				},
				{
					name: 'defaultOpen',
					type: 'boolean',
					default: 'true',
					description: 'Re-defaulted: the list starts open.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the rows to one density step; omitted, they follow the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides on the root, composed after Glaze's.",
				},
			],
		},
		{
			name: 'ThinkingStepsHeader',
			description:
				"UI SDK's `CollapsibleTrigger` props (`render`, the `<button>`'s attributes).",
			props: [
				{
					name: 'children',
					type: 'JSX.Element',
					default: "'Thinking'",
					description: 'The header label.',
				},
				{
					name: 'meta',
					type: 'JSX.Element',
					description:
						'Muted text after the label: how long it took, how many steps.',
				},
			],
		},
		{
			name: 'ThinkingStep',
			props: [
				{ name: 'label', type: 'string', description: "The step's text." },
				{
					name: 'description',
					type: 'string',
					description: 'Secondary text below the label.',
				},
				{
					name: 'meta',
					type: 'JSX.Element',
					description:
						'Muted text after the label, on its baseline: a duration, a count, a diff stat.',
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description:
						"The step's glyph, e.g. `IconSearch`; defaults to a dot.",
				},
				{
					name: 'showIcon',
					type: 'boolean',
					default: 'true',
					description: '`false` swaps the glyph for a small dot.',
				},
				{
					name: 'status',
					type: "'complete' | 'active' | 'pending' | 'upcoming' | 'error'",
					default: "'complete'",
					description:
						'`active` shimmers the label; `pending` renders nothing yet; `upcoming` shows a planned step quietly (a muted label, the glyph at 60%); `error` reads in the danger color.',
				},
				{
					name: 'delay',
					type: 'number',
					default: '0.08',
					description: "Seconds before the step's content fades in.",
				},
				{
					name: 'isLast',
					type: 'boolean',
					default: 'false',
					description: 'The last step draws no connector line.',
				},
				{
					name: 'children',
					type: 'JSX.Element',
					description: 'Content under the label: details, sources, an image.',
				},
			],
		},
		{
			name: 'ThinkingStepDetails',
			sdk: 'collapsible',
			description: 'A nested disclosure inside a step.',
			props: [
				{
					name: 'summary',
					type: 'string',
					description: 'The collapsed label, e.g. "Explored 6 files".',
				},
				{
					name: 'details',
					type: 'readonly string[]',
					description: 'Detail lines, rendered as a list.',
				},
				{
					name: 'defaultOpen',
					type: 'boolean',
					default: 'false',
					description: 'Whether the details start expanded.',
				},
				{
					name: 'children',
					type: 'JSX.Element',
					description: 'Custom content inside the expanded area.',
				},
			],
		},
		{
			name: 'ThinkingStepSource',
			description: 'One badge inside `ThinkingStepSources`.',
			props: [
				{
					name: 'color',
					type: 'BadgeColor',
					default: "'gray'",
					description: "The badge's color.",
				},
				{
					name: 'delay',
					type: 'number',
					default: '0',
					description: 'Seconds before the badge enters.',
				},
			],
		},
		{
			name: 'ThinkingStepImage',
			props: [
				{ name: 'src', type: 'string', description: 'Image URL.' },
				{
					name: 'alt',
					type: 'string',
					default: "''",
					description: 'Alt text.',
				},
				{
					name: 'caption',
					type: 'string',
					description: 'Caption below the image.',
				},
				{
					name: 'delay',
					type: 'number',
					default: '0',
					description: 'Seconds before the image enters.',
				},
			],
		},
	],
}

export default page
