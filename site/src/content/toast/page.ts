import type { DocPageData } from '../types'

import Actions from './examples/actions'
import actions from './examples/actions.tsx?code'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Position from './examples/position'
import position from './examples/position.tsx?code'
import PromiseToast from './examples/promise'
import promise from './examples/promise.tsx?code'
import Types from './examples/types'
import types from './examples/types.tsx?code'

const page: DocPageData = {
	intro: `Short notifications that come and go on their own. Call \`toast()\` from anywhere (a component, an action, a fetch handler); each toast's look comes from its data: a title, a description, a status, an action and a cancel button.

Toasts show in a \`ToastRegion\`: render one near the app's root, once, and every \`toast()\` call lands there. This site's layout renders one, so the examples below only call \`toast()\`.

\`\`\`tsx
import type { JSX } from '@solidjs/web'
import { ToastRegion } from '@celados/glaze/toast'

export default function App(props: { children?: JSX.Element }) {
	return (
		<>
			{props.children}
			<ToastRegion />
		</>
	)
}
\`\`\``,
	sections: [
		{
			title: 'Basic',
			text: '`toast(title, { description })` adds a toast to the stack in the bottom-right corner. It closes after 5 seconds; the timer pauses while the pointer or focus is in the stack, and F6 moves focus there.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Status',
			text: '`toast.success`, `.info`, `.warning` and `.error` draw the status glyph Banner uses; `.loading` draws a spinner.',
			example: { Component: Types, code: types },
		},
		{
			title: 'Actions',
			text: 'An `action` (Undo) and a `cancel` button, each running its callback and dismissing the toast. `closeLabel` on the region (`<ToastRegion closeLabel="Dismiss" />`) adds an × to every toast, named in the page\'s language.',
			example: { Component: Actions, code: actions },
		},
		{
			title: 'Promise',
			text: '`toast.promise(promise, { loading, success, error })` shows a loading toast and turns it into the outcome in place.',
			example: { Component: PromiseToast, code: promise },
		},
		{
			title: 'Position',
			text: "`side` (`top` or `bottom`) and `align` (`start`, `center` or `end`) pin the region to a corner or the middle of an edge, 24px in. A second region needs a queue of its own: `createToaster()` makes one, passed to the region as `toaster` and called like `toast()`. This example keeps its own region at the top so its toasts stay apart from the page's.",
			example: { Component: Position, code: position },
		},
	],
	design: `- Each toast is a raised card on surface level 3 with the level-3 shadow, 12px by 16px of padding, at most 356px wide (32px short of a narrow viewport).
- The newest toast sits in front; the ones behind peek out 10px each and shrink 5% a step. Hovering or focusing the stack fans it out with a 10px gap, and \`expanded\` keeps it fanned out.
- The stack moves on the slow spring (0.24s, bounce 0.12): a new toast enters from beyond the edge it sits on, and one leaving fades on the 0.16s ease-out exit.
- A swipe follows the finger with no transition, then lets go on the spring.
- Reduced motion keeps only the fades.`,
	api: [
		{
			name: 'ToastRegion',
			sdk: 'toast',
			props: [
				{
					name: 'closeLabel',
					type: 'string',
					description:
						'Adds a close button (×) to every toast, named by this text ("Dismiss"). Omitted, toasts close on their timer, a swipe, Escape, their action or cancel.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the toasts to one density step; omitted, the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the region, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description:
						"Withheld: each toast's content is its data. A toast of your own design uses `@ui-sdk/solid/toast` directly.",
				},
			],
		},
	],
}

export default page
