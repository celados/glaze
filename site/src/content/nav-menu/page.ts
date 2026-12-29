import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Status from './examples/status'
import status from './examples/status.tsx?code'

const page: DocPageData = {
	intro:
		"Nav menu is Fluid Functionalism's sidebar navigation list: a flat column of route links on one fluid hover scope, as in this site's own rail. The app's router owns the current route and passes it as `activeSlug`; a link whose `href` equals it is the current page. For a bar of panels, use [Navigation menu](/docs/navigation-menu).",
	sections: [
		{
			title: 'Basic',
			text: 'Each `NavItem` takes its position as `index`, which orders hover, focus and the arrow keys. The menu is one tab stop, on the current route: arrows, Home and End move between links.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'New and updated',
			text: '`isNew` and `isUpdated` put a status dot after the label. `dotColor` tints the dot of a new item; omitted, it is blue.',
			example: { Component: Status, code: status },
		},
	],
	design: `- One fluid hover scope covers every link: the highlight glides to the nearest link, so the gaps between rows never put it out, and a fresh pass fades it in rather than sliding from where it last was.
- The current route keeps its own background, which springs to the new row on the \`moderate\` spring when the route changes and leaves on the moderate exit tween.
- The keyboard focus ring is a separate layer that follows the focused link on the \`fast\` spring.
- Rows are 32px high (28px compact) with 12px of inline padding. A lit or current row turns its label foreground and its icon's stroke from 1.5 to 2.
- The current route's label is semibold; a hidden semibold copy reserves its width, so the weight change never shifts the row.`,
	api: [
		{
			name: 'NavMenu',
			description:
				'A `<nav>`; native attributes and handlers land on it. Name it with `aria-label`.',
			props: [
				{
					name: 'activeSlug',
					type: 'string | null',
					description:
						'The current route: the link whose `href` equals it is the current page (`aria-current="page"`).',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides on the `<nav>`, composed after Glaze's.",
				},
				{
					name: 'children',
					type: 'JSX.Element',
					description: 'The `NavItem`s.',
				},
			],
		},
		{
			name: 'NavItem',
			description:
				'An `<a>`; native anchor attributes and handlers land on it (a router link handles navigation in `onClick`).',
			props: [
				{
					name: 'label',
					type: 'string',
					description: "The link's text.",
				},
				{
					name: 'href',
					type: 'string',
					description: "The route; compared with the menu's `activeSlug`.",
				},
				{
					name: 'index',
					type: 'number',
					description:
						"The link's position in the menu, from 0: hover, focus and arrow order.",
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A leading glyph.',
				},
				{
					name: 'isNew',
					type: 'boolean',
					default: 'false',
					description: 'A status dot after the label.',
				},
				{
					name: 'isUpdated',
					type: 'boolean',
					default: 'false',
					description: 'A blue status dot after the label.',
				},
				{
					name: 'dotColor',
					type: 'string',
					description:
						'CSS color of the dot of an `isNew` item; omitted, blue.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides on the link, composed after Glaze's.",
				},
			],
		},
	],
}

export default page
