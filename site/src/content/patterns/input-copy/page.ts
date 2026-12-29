import source0 from '~/patterns/blocks/input-copy?pattern'

import type { DocPageData } from '../../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import ButtonVariant from './examples/button-variant'
import buttonVariant from './examples/button-variant.tsx?code'
import CopyCallback from './examples/copy-callback'
import copyCallback from './examples/copy-callback.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import LeftAligned from './examples/left-aligned'
import leftAligned from './examples/left-aligned.tsx?code'
import WithLabel from './examples/with-label'
import withLabel from './examples/with-label.tsx?code'

const page: DocPageData = {
	intro: `A pattern, not a library component: apps keep building this row by hand (a button that writes \`navigator.clipboard\`, the value beside it, the copied and failed glyphs), and each one wants its own wording, timing and clipboard, so you copy it and change it. The whole row is one button (UI SDK's Button) holding the value and the copy action; a press writes the value and the action swaps to a check, or a red × when the write fails, for 2 seconds.`,
	sections: [
		{
			title: 'Basic',
			text: 'The icon variant: a copy glyph named by a tooltip. Click anywhere on the row, or Tab to it and press Enter or Space.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'With Label',
			text: '`label` sits above the value and joins the button\'s name: "Copy Install command".',
			example: { Component: WithLabel, code: withLabel },
		},
		{
			title: 'Button Variant',
			text: '`variant="button"` shows the glyph with a Copy label, which turns into Copied or Failed. No tooltip.',
			example: { Component: ButtonVariant, code: buttonVariant },
		},
		{
			title: 'Left Aligned',
			text: '`align="left"` puts the copy action before the value, in both variants.',
			example: { Component: LeftAligned, code: leftAligned },
		},
		{
			title: 'Disabled',
			text: '`disabled` dims the row to half and ignores presses; the button leaves the tab order.',
			example: { Component: Disabled, code: disabled },
		},
		{
			title: 'Copy Callback',
			text: '`onCopy` runs after a write succeeded, never after a failed one.',
			example: { Component: CopyCallback, code: copyCallback },
		},
	],
	design: `- The swap crossfades: the copy glyph shrinks out to 0.8 on the fast exit while the check or × grows in from 0.6 on the fast spring and its stroke draws itself (0 → 1 over the same 0.08s, ease-out). The leaving glyph is an inert snapshot over the action, so the row never changes size.
- A copy while a result shows plays it again and restarts the 2-second window: each result is keyed by a copy counter.
- In the button variant an invisible "Copied" shares the label's grid cell, so Copy, Copied and Failed never shift the row's width.
- Hovering the row tints the mono value with the accent at 20% and thickens the strokes 1.5 → 2 over 80ms, so the whole value reads as the click target.
- The tooltip (icon variant, 500ms delay) turns into "Copied" only if it was showing when the press began; a press never summons it, and when the result ends under a resting pointer it closes and stays shut until the pointer leaves.
- The button's name follows the state ("Copy", "Copied", "Copy failed", with the label after it), and a hidden status line announces the result once.
- Where the Clipboard API is missing or refused (an insecure context, a permissions policy), the copy falls back to \`execCommand('copy')\` on an off-screen textarea; the failed state shows only when both fail. \`navigator\` is read only on a press, never while the page renders on the server.`,
	api: [
		{
			name: 'InputCopy',
			description:
				'The root forwards native attributes and handlers (`id`, `data-*`, `aria-*`, `style`) to its `<div>`.',
			props: [
				{
					name: 'value',
					type: 'string',
					description:
						'The text shown in the row and written to the clipboard.',
				},
				{
					name: 'label',
					type: 'string',
					description:
						'A label above the value; the button is then named "Copy <label>".',
				},
				{
					name: 'variant',
					type: "'icon' | 'button'",
					default: "'icon'",
					description:
						'The copy glyph named by a tooltip, or the glyph with a visible Copy label.',
				},
				{
					name: 'align',
					type: "'right' | 'left'",
					default: "'right'",
					description: 'Which side of the value the copy action sits on.',
				},
				{
					name: 'onCopy',
					type: '() => void',
					description: 'Called after a copy succeeded.',
				},
				{
					name: 'disabled',
					type: 'boolean',
					default: 'false',
					description: 'Dims the row and ignores presses.',
				},
				{
					name: 'timeout',
					type: 'number',
					default: '2000',
					description:
						'How long, in ms, a result shows before the copy glyph returns. A new copy restarts it.',
				},
				{
					name: 'write',
					type: '(value: string) => Promise<void> | void',
					description:
						"Writes the value. The default is `navigator.clipboard.writeText` with the `execCommand('copy')` fallback; a throw or a rejection shows the failed state.",
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the row to one density step (36px or 26px); omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleXStyles',
					description: 'StyleX overrides on the root, composed last.',
				},
			],
		},
	],
	source: source0,
}

export default page
