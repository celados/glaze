import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Confirm from './examples/confirm'
import confirm from './examples/confirm.tsx?code'
import Pending from './examples/pending'
import pending from './examples/pending.tsx?code'

const page: DocPageData = {
	intro:
		'A question that needs an answer before the work goes on: deleting, leaving, discarding. It looks like a [Dialog](/docs/dialog) and is always modal, and an outside press never closes it, so the only ways out are its answers and Escape.',
	sections: [
		{
			title: 'Basic',
			text: "Put the least destructive answer first: Cancel takes focus when the dialog opens, so Enter never deletes by accident. The answering part's `value` comes back as `details.returnValue` in `onOpenChange`.",
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Pending answer',
			text: "An answer's `action` that returns a Promise keeps the dialog open and the button busy until it settles; `pendingAnnouncement` tells screen readers what is happening. A rejection keeps it open, so the person can try again or cancel.",
			example: { Component: Pending, code: pending },
		},
		{
			title: 'Await an answer',
			text: '`createConfirm<Payload>()` turns the dialog into a function: `await confirm(payload)` opens it with that payload and resolves `true` when the answer\'s `value` is `"confirm"`, `false` otherwise. One dialog asks for every row.',
			example: { Component: Confirm, code: confirm },
		},
	],
	design: `- The same panel as Dialog: a raised surface 4 steps above the one it opens on, 400px wide by default, with a 24px body that scrolls inside it.
- Enters on the slow tier (fade and scale 0.97 → 1, 0.24s, bounce 0.12) and leaves on a 0.16s ease-out tween; reduced motion keeps the fade.
- Always modal: the page is inert and does not scroll, focus is trapped, and the scrim covers it.
- An outside press never closes it; Escape counts as Cancel (\`dismissible={false}\` refuses it too).
- The title is the question and the description says what agreeing does: the panel is \`alertdialog\`, labelled by one and described by the other.`,
	api: [
		{
			name: 'AlertDialogContent',
			sdk: 'alert-dialog',
			props: [
				{
					name: 'width',
					type: "'sm' | 'lg' | 'xl'",
					default: "'sm'",
					description: "The panel's width: 400, 540 or 880px.",
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the panel to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the panel, composed after Glaze's.",
				},
				{
					name: 'contentStyles',
					type: 'StyleArg',
					description:
						'StyleX overrides for the padded, scrolling body inside the panel.',
				},
				{
					name: 'children',
					type: 'JSX.Element | (state) => JSX.Element',
					description:
						"The panel's content, or a function of the content state (its `payload`).",
				},
			],
		},
		{
			name: 'AlertDialogBackdrop',
			sdk: 'alert-dialog',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the scrim, composed after Glaze's.",
				},
			],
		},
	],
}

export default page
