import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Controlled from './examples/controlled'
import controlled from './examples/controlled.tsx?code'
import Controller from './examples/controller'
import controller from './examples/controller.tsx?code'
import Scrolling from './examples/scrolling'
import scrolling from './examples/scrolling.tsx?code'
import Sidebar from './examples/sidebar'
import sidebar from './examples/sidebar.tsx?code'
import Widths from './examples/widths'
import widths from './examples/widths.tsx?code'

const page: DocPageData = {
	intro:
		"`Dialog`, `DialogTrigger`, `DialogClose`, `DialogTitle` and `DialogDescription` are UI SDK's parts as they are; Glaze styles the title and description and adds the scrim (`DialogBackdrop`) and the panel (`DialogContent`). Compose a Glaze button into a trigger or a close part through `render`.",
	sections: [
		{
			title: 'Basic',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Sizes',
			text: '3 widths: `sm` for a confirmation, `lg` for a short form, `xl` for a layout of its own.',
			example: { Component: Widths, code: widths },
		},
		{
			title: 'With a sidebar',
			text: 'An `xl` dialog, a column of sections (vertical `Tabs`), a scrolling panel. Below `sm` a `Select` takes over.',
			example: { Component: Sidebar, code: sidebar },
		},
		{
			title: 'Scrolling content',
			text: 'Content taller than the window scrolls inside the panel, which keeps 16px from the viewport edges and its rounded corners. `initialFocus="content"` puts focus on the panel instead of the first button, so a reader starts at the top.',
			example: { Component: Scrolling, code: scrolling },
		},
		{
			title: 'Controlled',
			text: '`open` and `onOpenChange(open, details)` hold the state. `details.reason` says what closed it (`escape-key`, `outside-press`, `close-press`…) and `details.returnValue` is the `value` of the close part that was pressed.',
			example: { Component: Controlled, code: controlled },
		},
		{
			title: 'One dialog, many triggers',
			text: '`createDialogController()` connects triggers anywhere on the page to one dialog. Each trigger passes a `payload`, and the content renders from it as a function of its state. `controller.open()` opens it from code and resolves with how it closed.',
			example: { Component: Controller, code: controller },
		},
	],
	design: `- Enters and exits on the slow tier: the panel fades and scales 0.97 → 1 on a spring (0.24s, bounce 0.12); the exit is a quicker plain tween (0.16s, ease-out), so a dismissal reads crisp and final rather than replaying the entrance in reverse.
- The scrim fades with the panel and is gone when the panel is, never before it.
- Enter and exit are CSS transitions on UI SDK's \`data-starting-style\` / \`data-ending-style\`, and UI SDK keeps the panel mounted until its exit has finished.
- Reduced motion keeps the fade and drops the scale.
- Elevation: the panel sits 4 surface steps above the surface it opens on (capped at 8) and provides that level to its children, so menus and popovers opened inside a dialog walk further up the ladder on their own.
- A ghost ✕ sits 12px in from the top end corner, over the body, and stays put while the body scrolls; it comes after the content, so focus lands on the content first.
- Three widths: sm 400, lg 540, xl 880, each one notch narrower in compact regions (360 / 480 / 800). Width only: the 24px padding stays put.
- On a narrow screen the panel keeps 16px from every edge, and its height stops at the visible viewport less 32px (above an on-screen keyboard); the body scrolls inside it.
- \`presentation="sheet"\`, or \`"auto"\` on a small touch screen, turns the panel into a sheet from the bottom edge, which UI SDK moves and swipes.`,
	api: [
		{
			name: 'DialogContent',
			sdk: 'dialog',
			props: [
				{
					name: 'width',
					type: "'sm' | 'lg' | 'xl'",
					default: "'sm'",
					description:
						"The panel's width: 400, 540 or 880px (360, 480 or 800 in compact regions).",
				},
				{
					name: 'closeButton',
					type: 'boolean',
					default: 'true',
					description:
						"The ✕ in the panel's top end corner. Pass `false` when the content has its own way out, such as a command palette that closes on Escape and on a pick, or draws its own ✕ (a development build warns when the dialog's own content has another ✕: an icon-only `DialogClose` unnamed or named as `closeLabel`, also one mounted later; a nested dialog's ✕ and an icon-only close for another action are not).",
				},
				{
					name: 'closeLabel',
					type: 'string',
					default: "'Close'",
					description: "The ✕'s accessible name.",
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
						"StyleX overrides for the panel (width, surface, radius), composed after Glaze's. Key layout on `data-presentation` (`dialog` or `sheet`) when it should differ.",
				},
				{
					name: 'contentStyles',
					type: 'StyleArg',
					description:
						'StyleX overrides for the padded, scrolling body inside the panel (padding, gap, layout).',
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
			name: 'DialogBackdrop',
			sdk: 'dialog',
			description:
				'The scrim behind a modal dialog. Leave it out with `modal={false}`.',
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
