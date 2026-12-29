import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Delay from './examples/delay'
import delay from './examples/delay.tsx?code'
import FollowCursor from './examples/follow-cursor'
import followCursor from './examples/follow-cursor.tsx?code'
import Group from './examples/group'
import GroupVertical from './examples/group-vertical'
import groupVertical from './examples/group-vertical.tsx?code'
import group from './examples/group.tsx?code'
import Placement from './examples/placement'
import placement from './examples/placement.tsx?code'
import Rich from './examples/rich'
import rich from './examples/rich.tsx?code'
import Shortcut from './examples/shortcut'
import shortcut from './examples/shortcut.tsx?code'

const page: DocPageData = {
	intro:
		'A few words that name or describe a control. A tooltip on a control with no name of its own (an icon button) becomes its name; on a control that has one, it describes it. Keep it to text: a tooltip cannot be focused, so nothing in it can be clicked.',
	sections: [
		{
			title: 'Basic',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Placement',
			text: '`side` on the content places the label; `top` is the default, and it flips when there is no room.',
			example: { Component: Placement, code: placement },
		},
		{
			title: 'Rich Content',
			text: 'A title and a muted line under it, still text only: a tooltip cannot be focused, so nothing in it can be clicked.',
			example: { Component: Rich, code: rich },
		},
		{
			title: 'Keyboard shortcut',
			text: '`shortcut` on the root, like `"mod+s"`, draws the keystroke as a keycap after the label (`⌘S` on Apple platforms, `Ctrl+S` elsewhere) and gives the trigger `aria-keyshortcuts`. Every one-line tooltip is the same height, with a keycap or without. The tooltip only shows the keys: bind them yourself.',
			example: { Component: Shortcut, code: shortcut },
		},
		{
			title: 'Group',
			text: 'Once a tooltip is open, the next one opens at once, without its enter, and only one shows at a time: moving along a toolbar reads as one label following the pointer. No provider or wrapper is needed.',
			example: { Component: Group, code: group },
		},
		{
			title: 'Vertical group',
			text: 'A vertical toolbar: the same group, with the tooltips on the side.',
			example: {
				Component: GroupVertical,
				code: groupVertical,
				stage: { minHeight: 240 },
			},
		},
		{
			title: 'Follow cursor',
			text: 'For tall or wide triggers, a centered tooltip sits far from the pointer. `anchor` takes a point, so the content can track the pointer along one axis while `side` keeps the other.',
			example: {
				Component: FollowCursor,
				code: followCursor,
				stage: { minHeight: 220 },
			},
		},
		{
			title: 'Delay',
			text: '`delay` is how long the pointer rests on the trigger before the tooltip opens, 600ms by default; keyboard focus opens it at once. `closeDelay` keeps it open after the pointer leaves.',
			example: { Component: Delay, code: delay },
		},
	],
	design: `- The bubble is an inverted surface: the foreground as its fill and the page color as its ink, in the caption size at regular weight, 4px by 8px of padding, at most 240px wide.
- Enters on the fast tier (0.08s spring), fading and scaling from 0.96 toward its trigger, and fades out on the quicker 0.06s ease-out exit. Reduced motion keeps the fade and drops the scale.
- A tooltip that opens at once because a neighbor was just open skips its enter, so a sweep along a row never flickers.
- Every one-line tooltip is the same height, with a keystroke or without: the keycap is the inverted key cap, pulled out of the row's height (\`-5px\` block margins) so it never makes the bubble taller or makes it flip sooner than its neighbors.
- A keystroke is never bare text: pass it as \`shortcut\`, never as part of the label.
- A disabled control that needs its tooltip (to say why it is unavailable) stays focusable and hoverable with \`aria-disabled\` instead of \`disabled\`.`,
	api: [
		{
			name: 'TooltipContent',
			sdk: 'tooltip',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the label to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the label, composed after Glaze's.",
				},
				{
					name: 'children',
					type: 'JSX.Element | (state) => JSX.Element',
					description:
						"The label: plain text, or a function of the content state (its `payload`). With the root's `shortcut`, Glaze appends the keycap.",
				},
			],
		},
	],
}

export default page
