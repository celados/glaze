import type { DocPageData } from '../types'

import CustomRow from './examples/custom-row'
import customRow from './examples/custom-row.tsx?code'
import Region from './examples/region'
import region from './examples/region.tsx?code'
import Toolbar from './examples/toolbar'
import toolbar from './examples/toolbar.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'The principle',
			text: `An interface reads as one product when its controls share a sizing rhythm.
A button next to a select next to a segmented control should land on the same
height.

Each size scales text, icons and padding together. Compact is for dense,
data-heavy tools; default is the right call for everything else. Switch the
size in the panel on the right to see this toolbar step down.`,
			example: { Component: Toolbar, code: toolbar },
		},
		{
			title: 'Typography scale',
			text: `Type follows the ladder. Compact drops each of the \`text()\` roles one notch,
size and leading together, so a dense screen keeps the same hierarchy at a
smaller size. The full scale lives on [Typography](/docs/typography).`,
		},
		{
			title: 'Compact regions',
			text: `Density is a region decision, not a per-control one. Spread \`sizes.compact\`
(\`@celados/glaze/tokens/sizes.stylex\`) on the region and everything inside
follows, menus and lists included: popups open in the browser's top layer
inside the element that opened them, so they read the region's tokens. Open
both Selects.`,
			example: { Component: Region, code: region },
		},
		{
			title: 'Custom rows',
			text: `A row of your own lands on the same ladder: \`size.control\` tall, padded with
\`size.px\` or \`size.itemPx\`, gapped by \`size.gap\`. A popup row lines up with
the trigger that opened it because they share this height; a 40px row beside
them is a third height.`,
			example: { Component: CustomRow, code: customRow },
		},
		{
			title: 'Token reference',
			text: `The \`size\` group (\`@celados/glaze/tokens.stylex\`), both steps:

| Token | Default | Compact |
| --- | --- | --- |
| \`control\` | 36px | 28px |
| \`text\` | 13px | 12px |
| \`icon\` | 16px | 14px |
| \`px\` (control padding) | 12px | 10px |
| \`itemPx\` (row padding) | 8px | 6px |
| \`gap\` | 8px | 4px |
| \`buttonPx\` / \`buttonGap\` | 16px / 6px | 12px / 4px |
| \`segmentItem\` / \`segmentPad\` | 28px / 4px | 24px / 2px |
| \`switchTrackWidth\` × \`switchTrackHeight\`, \`switchThumb\` | 34 × 20, 16px | 28 × 16, 12px |
| \`checkSquare\` | 16px | 14px |
| \`badgeHeight\` | 24px | 20px |
| \`navRow\` (sidebar row) | 32px | 28px |
| \`calendarCell\` | 36px | 32px |

Every value is \`calc(<n> * scaling.unit)\`, so [scaling](/docs/theming) multiplies
whichever step is applied.`,
		},
		{
			title: 'Component size prop',
			text: `Components that follow the ladder take \`size: 'default' | 'compact'\` (and
their style functions a \`size\` option: \`button({ size: 'compact' })\`). It pins
that one component and wins over the region. Reach for it only for the rare
control that must differ from everything around it.`,
		},
	],
	design: `- Two steps only: default 36px controls and compact 28px. Every dimension steps down together (text 13→12px, icon 16→14px, control padding 12→10px, row padding 8→6px, gap 8→4px), so the whole control shrinks, not just its box.
- One \`control\` height for bounded controls (buttons, inputs, select triggers) and for list and menu rows, so a popup row lines up with the trigger that opened it.
- Compact halves the \`gap\` token (8 → 4px): density is spacing as much as control height, and control-to-control spacing comes from the ladder, not from layout code.
- Type follows the ladder: compact drops each role one notch, size and leading together (body 13/20 → 12/18, caption 12/16 → 11/14).
- Resolution order: a component's \`size\` prop, then the region's \`sizes\` bundle, then the root's.`,
	api: [
		{
			name: 'sizes',
			description:
				'`@celados/glaze/tokens/sizes.stylex` (also `@celados/glaze/tokens`).',
			props: [
				{
					name: 'default',
					type: 'StyleXStyles[]',
					description:
						"FF's default step: 36px controls. Restates the defaults, so a nested region can switch back.",
				},
				{
					name: 'compact',
					type: 'StyleXStyles[]',
					description: '28px controls, and everything that steps with them.',
				},
			],
		},
		{
			name: 'size prop',
			description:
				'On Button (`button()`), Badge, Select, Tabs, Menu, Checkbox, Radio, Switch, Slider, Accordion, Card, SegmentedControl and the other foundation components.',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						"Pins this component to one step; omitted, it follows the region's size theme.",
				},
			],
		},
	],
}

export default page
