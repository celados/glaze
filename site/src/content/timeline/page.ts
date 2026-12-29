import type { DocPageData } from '../types'

import Activity from './examples/activity'
import activity from './examples/activity.tsx?code'
import Color from './examples/color'
import color from './examples/color.tsx?code'
import Controller from './examples/controller'
import controller from './examples/controller.tsx?code'
import Icons from './examples/icons'
import icons from './examples/icons.tsx?code'
import Steps from './examples/steps'
import steps from './examples/steps.tsx?code'

const page: DocPageData = {
	intro:
		"Use a Timeline for things that happened, or will: a project's activity, an order's status history, a release's milestones, the steps of a checkout. It is UI SDK's Timeline: a list for screen readers, one tab stop for keyboards, and the arrow keys move between events. Name it with `aria-label`.",
	sections: [
		{
			title: 'Activity',
			text: 'Dated events, newest first, with no status. `time` is what shows; `datetime` is its machine-readable date.',
			example: { Component: Activity, code: activity },
		},
		{
			title: 'Icons',
			text: "`icon` puts a glyph in the marker, in place of a complete step's tick.",
			example: { Component: Icons, code: icons },
		},
		{
			title: 'Steps',
			text: 'Steps of a process run in a row with `orientation="horizontal"`; each item\'s `status` is `complete`, `current` or `upcoming`. `loop={false}` stops the arrow keys at the ends.',
			example: { Component: Steps, code: steps },
		},
		{
			title: 'Controller',
			text: '`createTimelineController()` moves focus from outside: here a button sends it back to the current step, which is also where Tab lands.',
			example: { Component: Controller, code: controller },
		},
		{
			title: 'Color',
			text: "Complete and current steps take the region's brand; `color` picks a status, `gray` (ink) or an imported brand bundle.",
			example: { Component: Color, code: color },
		},
	],
	design: `- Each item is a grid: the marker in its own column (its own row when horizontal), the connector running from it to the next item, and the title, time and description beside it (under it when horizontal).
- A complete step is a solid marker with a tick and an accent connector; the current one is a ringed marker with foreground text; an upcoming one is a hollow marker with muted text, muted rather than dimmed so it stays legible.
- Events without a status are plain dots.
- The last item draws no connector, before hydration too.
- Status colors fade over the shared color-fade duration, so a step moving forward reads as one change.
- Right to left, the row runs from the right and the arrow keys swap.`,
	api: [
		{
			name: 'Timeline',
			sdk: 'timeline',
			props: [
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the timeline to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					description:
						"The accent of complete and current steps. Omitted, the region's brand.",
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'Step 12 for the accent.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the root, composed after Glaze's.",
				},
			],
		},
		{
			name: 'TimelineItem',
			sdk: 'timeline',
			description:
				'Glaze renders the marker, connector, title, time and description from data. Free-form events use `@ui-sdk/solid/timeline` directly.',
			props: [
				{
					name: 'label',
					type: 'string',
					description:
						"The event's name, shown as its title; it names the list item.",
				},
				{
					name: 'time',
					type: 'string',
					description: 'When it happened, as shown ("2:32 PM").',
				},
				{
					name: 'datetime',
					type: 'string',
					description: 'The machine-readable date of `time`.',
				},
				{
					name: 'description',
					type: 'string',
					description:
						'More about the event, muted; it describes the list item.',
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description:
						"A glyph in the marker, in place of a complete step's tick.",
				},
				{
					name: 'children',
					type: '—',
					description: 'Withheld: Glaze renders the item from its data.',
				},
			],
		},
	],
}

export default page
