import type { DocPageData } from '../types'

import ActiveLabel from './examples/active-label'
import activeLabel from './examples/active-label.tsx?code'
import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Icons from './examples/icons'
import icons from './examples/icons.tsx?code'
import Underline from './examples/underline'
import underline from './examples/underline.tsx?code'
import Vertical from './examples/vertical'
import vertical from './examples/vertical.tsx?code'

const page: DocPageData = {
	intro:
		'`Tabs` holds the selection, `TabsList` the row of `TabsTab`s, and each `TabsPanel` shows when its `value` is selected. Tabs switch panels in place; a choice of one value from a track is [Segmented control](/docs/segmented-control).',
	sections: [
		{
			title: 'Basic',
			text: '`value` and `onValueChange` hold the selection. The subtle tabs select on Enter or Space: arrows move focus, so moving through the tabs does not switch panels on the way.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'With icons',
			text: '`icon` puts a glyph before the label. It stays out of the accessible name.',
			example: { Component: Icons, code: icons },
		},
		{
			title: 'Active label',
			text: '`activeLabel` shows the text on the selected tab only; the others collapse to their icon and keep their label as their name. Give every tab an `icon`.',
			example: { Component: ActiveLabel, code: activeLabel },
		},
		{
			title: 'Underline',
			text: '`variant="underline"` is text over a hairline with a sliding underline, for page- or panel-level navigation; the subtle default suits compact and toolbar contexts. Underline tabs select as focus moves (`activation="automatic"`); set `activation` to change either default.',
			example: { Component: Underline, code: underline },
		},
		{
			title: 'Vertical',
			text: '`orientation="vertical"` stacks the tabs beside the panels, on either variant; Up and Down move between them and the indicator runs down the column.',
			example: { Component: Vertical, code: vertical },
		},
	],
	design: `- The hover pill fades in on the hovered tab at 0.4 opacity, glides between unselected tabs on the \`fast\` spring and fades out where it is when the pointer leaves. It hides over the selected tab and never crosses it: past the selected tab a new pill fades in. The selected pill keeps its full opacity while another tab is hovered.
- The selected indicator travels on the \`moderate\` spring; its first placement does not travel, so a page never loads with a sliding tab.
- A label reserves its semibold width, so selecting a tab never moves its neighbours or the indicator.
- \`activeLabel\` opens the selected label and closes the others on the \`fast\` spring, with the icon-to-label gap opening alongside.
- The focus ring is each tab's own 1px outline on \`:focus-visible\`, so it is never clipped by a scrolling list.
- Activation is manual on the subtle tabs: arrows move focus, Enter or Space selects. Underline tabs select as focus moves.
- Hover answers a mouse only, so touch never leaves a pill behind; reduced motion keeps the fades and drops the travel.`,
	api: [
		{
			name: 'Tabs',
			sdk: 'tabs',
			props: [
				{
					name: 'variant',
					type: "'subtle' | 'underline'",
					default: "'subtle'",
					description:
						'`subtle`: standalone pills with a tinted selection. `underline`: text tabs over a hairline with a sliding underline, for page-level navigation.',
				},
				{
					name: 'activation',
					type: "'manual' | 'automatic'",
					default: "'manual' (subtle), 'automatic' (underline)",
					description:
						"UI SDK's prop, re-defaulted per variant: manual selects on Enter or Space, automatic as focus moves.",
				},
				{
					name: 'activeLabel',
					type: 'boolean',
					default: 'false',
					description:
						'`subtle` only: just the selected tab shows its label; the others show their icon and keep the label as their name.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the tabs to one size step; omitted, they follow the size theme.',
				},
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					description: "The accent. Omitted, it follows the region's brand.",
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'Step 12 for the solid fill and text.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the root, composed after Glaze's.",
				},
			],
		},
		{
			name: 'TabsList',
			sdk: 'tabs',
			description: 'Renders the tabs, then the selected indicator after them.',
			props: [],
		},
		{
			name: 'TabsTab',
			sdk: 'tabs',
			props: [
				{
					name: 'label',
					type: 'string',
					description:
						"The tab's text; it names the tab, also while `activeLabel` hides it.",
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description:
						'A leading icon, out of the accessible name: muted, then foreground with a heavier stroke on hover, focus or selection.',
				},
				{
					name: 'children',
					type: '—',
					description:
						'Withheld: Glaze lays out the tab. A tab that navigates renders a link through `render`; free-form content uses the primitive.',
				},
			],
		},
		{
			name: 'TabsPanel',
			sdk: 'tabs',
			props: [
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the panel, composed after Glaze's (the app's own layout).",
				},
			],
		},
	],
}

export default page
