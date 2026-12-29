import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Click from './examples/click'
import click from './examples/click.tsx?code'
import Collapsed from './examples/collapsed'
import collapsed from './examples/collapsed.tsx?code'
import Compact from './examples/compact'
import compact from './examples/compact.tsx?code'
import Dropdown from './examples/dropdown'
import dropdown from './examples/dropdown.tsx?code'
import Expand from './examples/expand'
import expand from './examples/expand.tsx?code'
import Icons from './examples/icons'
import icons from './examples/icons.tsx?code'
import Links from './examples/links'
import links from './examples/links.tsx?code'
import Long from './examples/long'
import long from './examples/long.tsx?code'
import Overflow from './examples/overflow'
import overflow from './examples/overflow.tsx?code'
import Separator from './examples/separator'
import separator from './examples/separator.tsx?code'
import playground from './playground'

const page: DocPageData = {
	intro:
		"A breadcrumb shows where a page sits in the app and links back up the trail. Glaze ships it as a look, not a component: each crumb is the app's own link (a plain `<a>` or the router's), so the app writes the `<nav>`, the `<ol>` and its links, and spreads one part function of `breadcrumb()` on each.",
	sections: [
		{ title: 'Playground', playground },
		{
			title: 'Basic',
			text: 'Each crumb carries its separator as a trailing chevron inside it; the last item hides it, so every crumb can carry one. The current page is a `<span aria-current="page">`. `attachFluidHover` on the `<ol>` lets one highlight glide along the trail.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'With icons',
			text: '`icon()` on a glyph before the label; a step can be its icon alone, named by `aria-label`.',
			example: { Component: Icons, code: icons },
		},
		{
			title: 'Long step name',
			text: 'The trail stays on one row. Links stop at 12rem (10rem compact) and cut with an ellipsis, so short steps are never cut; the current page is the one crumb that gives way, taking whatever room is left.',
			example: { Component: Long, code: long },
		},
		{
			title: 'Dropdown on a step',
			text: 'A step that opens a menu is a Glaze [Menu](/docs/menu) trigger wearing `link()`. Its chevron turns down while hovered, focused or open, so the step needs no second chevron. The collapsed middle of a long trail is the same trigger around `ellipsis()`, named by its `aria-label`.',
			example: { Component: Dropdown, code: dropdown },
		},
		{
			title: 'Open on click',
			text: 'Both menus open on a press, the way every Glaze menu does. The ellipsis carries a tooltip naming what it hides.',
			example: { Component: Click, code: click },
		},
		{
			title: 'Collapsed',
			text: 'The middle of a long trail behind one step: a Menu trigger around `ellipsis()`, named by its `aria-label`, listing the hidden steps.',
			example: { Component: Collapsed, code: collapsed },
		},
		{
			title: 'Collapse on overflow',
			text: 'The trail hides steps after the first, nearest first, while the current page would be cut, and brings them back as room returns. The measuring is a `ResizeObserver` in the example: drag the edge.',
			example: { Component: Overflow, code: overflow },
		},
		{
			title: 'Expand in place',
			text: 'The ellipsis as a plain button: pressing it puts the hidden steps back in the trail.',
			example: { Component: Expand, code: expand },
		},
		{
			title: 'Custom separator',
			text: '`separator()` styles whatever glyph or text you put in the crumb.',
			example: { Component: Separator, code: separator },
		},
		{
			title: 'Framework links',
			text: "The crumb styles are classes: spread `link()` on your router's link component, which renders the `<a>`.",
			example: { Component: Links, code: links },
		},
		{
			title: 'Compact',
			text: "`breadcrumb({ size: 'compact' })` pins the 24px step; omitted, the trail follows the region's size theme (28px by default).",
			example: { Component: Compact, code: compact },
		},
	],
	design: `- Crumbs are one segment item high (28px, 24px compact) with the row padding, so the highlight has room around the text, and the current page keeps the same padding so its text lines up with the links.
- The separator sits inside each crumb, so crumbs sit flush and the highlight glides along the trail without going dark between items.
- Links and menu buttons are muted at rest and turn foreground under the pointer, on keyboard focus (which also draws the focus ring) and while their menu is open. The current page is foreground at the normal weight: color, not weight, marks where you are.
- The separator is a chevron 2px under the glyph size, muted and hidden from assistive technology. On a menu step it turns 90° to point down over 150ms ease-out, off under reduced motion; right to left it mirrors and turns the other way.
- The trail never wraps: links truncate at their cap, the current page wherever the row runs out.`,
	api: [
		{
			name: 'breadcrumb(options?)',
			description:
				"Returns one function per part; each returns `{ class, style }` to spread on the app's element, and takes extra StyleX styles that compose after the part's own. Parts: `root` (the `<nav>`), `list` (the `<ol>`), `item` (each `<li>`), `link` (a link or a menu button), `page` (the current page), `label`, `icon`, `separator`, `ellipsis`, and `highlight` (for `attachFluidHover`). `breadcrumbStyleList()` returns the same parts as StyleX style lists, for composing two looks on one element.",
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						"Pins one size step (28px crumbs, 24px compact); omitted, the region's size theme.",
				},
			],
		},
	],
}

export default page
