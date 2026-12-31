import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Controlled from './examples/controlled'
import controlled from './examples/controlled.tsx?code'
import FeaturedCard from './examples/featured-card'
import featuredCard from './examples/featured-card.tsx?code'
import NoViewport from './examples/no-viewport'
import noViewport from './examples/no-viewport.tsx?code'

const page: DocPageData = {
	intro:
		"A navigation menu holds a site's main links: a row of triggers, each opening a panel of links, beside plain links. For a list of actions, use [Menu](/docs/menu); for an app's sidebar of routes, [Nav menu](/docs/nav-menu). Name it with `aria-label`.",
	sections: [
		{
			title: 'Basic',
			text: 'Hover or press a trigger to open its panel. Panels open in one `NavigationMenuViewport`, which resizes to the open panel and slides between them. `columns` lays a panel out in two columns; a `NavigationMenuLink` directly in an item is a plain link in the bar.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Without a viewport',
			text: 'Leave out `NavigationMenuViewport` and each panel opens as its own popup under its trigger.',
			example: { Component: NoViewport, code: noViewport },
		},
		{
			title: 'Controlled',
			text: '`value` and `onValueChange` hold the open item (`null` when closed); a controller from `createNavigationMenuController()` opens one from outside.',
			example: { Component: Controlled, code: controlled },
		},
		{
			title: 'Bar color',
			text: 'For a bar over a photo, pass a StyleX style such as `{ [colors.mutedForeground]: colors.foreground }` to the `styles` prop on each trigger and top-level link. This keeps the panel colors and the built-in hover, focus and open styles.',
		},
		{
			title: 'Featured card',
			text: 'For a custom layout, use `NavigationMenuLink` from `@ui-sdk/solid/navigation-menu` with `navigationMenuStyle().link(...)`. The card shares the sliding highlight with the other links and closes the panel even when it points to the same page.',
			example: { Component: FeaturedCard, code: featuredCard },
		},
	],
	design: `- Triggers are ghost buttons with a chevron that turns over while their panel is open. Hover is one soft pill that slides along the bar; the open trigger keeps a pill of its own that travels on the \`moderate\` spring.
- The viewport is a popup surface. It resizes and moves with the open panel on the \`moderate\` spring, enters from 96% scale and fades out on the \`moderate\` exit.
- Panels slide in from the side the next trigger is on, so moving along the bar reads as moving through one strip.
- A long panel stops at the space available and scrolls.
- Reduced motion keeps the fades and drops every movement and resize.`,
	api: [
		{
			name: 'NavigationMenu',
			sdk: 'navigation-menu',
			description: 'Glaze renders the open-item indicator after the children.',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the menu to one size step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the `<nav>`, composed after Glaze's.",
				},
			],
		},
		{
			name: 'NavigationMenuTrigger',
			sdk: 'navigation-menu',
			props: [
				{
					name: 'label',
					type: 'string',
					description: "The trigger's text; it names the button.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the trigger, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze renders the label and the chevron.',
				},
			],
		},
		{
			name: 'NavigationMenuContent',
			sdk: 'navigation-menu',
			description:
				"The panel is the app's region: its `children`, usually `NavigationMenuLink`s.",
			props: [
				{
					name: 'columns',
					type: 'boolean',
					default: 'false',
					description: "Lays the panel's links out in two columns.",
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the panel, composed after Glaze's (the app's own width, grid, padding).",
				},
			],
		},
		{
			name: 'NavigationMenuLink',
			sdk: 'navigation-menu',
			description:
				'Takes `href`, `current`, and `render` for a router link, from UI SDK.',
			props: [
				{
					name: 'label',
					type: 'string',
					description: "The link's text; it names the link.",
				},
				{
					name: 'description',
					type: 'string',
					description: 'A muted line under the label.',
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A leading glyph.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the link, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description:
						"Withheld: the row's structure is Glaze's; for free-form panel items use `NavigationMenuLink` from `@ui-sdk/solid/navigation-menu` with `@celados/glaze/stylex/navigation-menu`.",
				},
			],
		},
	],
}

export default page
