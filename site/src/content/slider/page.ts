import type { DocPageData } from '../types'

import Compact from './examples/compact'
import compact from './examples/compact.tsx?code'
import Default from './examples/default'
import DefaultDisabled from './examples/default-disabled'
import defaultDisabled from './examples/default-disabled.tsx?code'
import DefaultFormat from './examples/default-format'
import defaultFormat from './examples/default-format.tsx?code'
import defaultCode from './examples/default.tsx?code'
import Disabled from './examples/disabled'
import disabled from './examples/disabled.tsx?code'
import Format from './examples/format'
import format from './examples/format.tsx?code'
import NonUniform from './examples/non-uniform'
import nonUniform from './examples/non-uniform.tsx?code'
import Range from './examples/range'
import range from './examples/range.tsx?code'
import Scrubber from './examples/scrubber'
import scrubber from './examples/scrubber.tsx?code'
import Steps from './examples/steps'
import steps from './examples/steps.tsx?code'
import ValueDisplay from './examples/value-display'
import valueDisplay from './examples/value-display.tsx?code'

const page: DocPageData = {
	intro: `One component, two designs. The \`track\` look (FF's compact design) is a knob
per value on a pill, with the value beside it; it draws ranges, value lists and
step dots. The \`pips\` and \`scrubber\` looks (FF's default-size design) are a
32px row the fill floods up to a handle line, with the label and value inside.
\`size="compact"\` or any track-only prop picks the \`track\` look, so no
capability is ever lost; otherwise the slider draws \`pips\`.`,
	sections: [
		{
			title: 'Compact',
			text: '`value` and `onValueChange` hold the value. Without a visible `label`, name the thumb with `aria-label`.',
			example: { Component: Compact, code: compact },
		},
		{
			title: 'Range',
			text: 'An array value draws a thumb per entry. With a `label`, each thumb is named from it ("Price minimum", "Price maximum") unless `thumbLabels` says otherwise.',
			example: { Component: Range, code: range },
		},
		{
			title: 'Steps',
			text: '`showSteps` draws a dot per `step`; the thumb snaps to them.',
			example: { Component: Steps, code: steps },
		},
		{
			title: 'Non-uniform Steps',
			text: "`steps` is a list of the values the slider takes, each at its numeric place; `min`, `max` and `step` are ignored. The arrow keys walk the list, and the value, the form value and the screen reader's text carry the entry itself.",
			example: { Component: NonUniform, code: nonUniform },
		},
		{
			title: 'Value Display',
			text: '`valuePosition` puts the value `left` or `right` of the track, `top`, `bottom`, or in a `tooltip` over each thumb while the slider is hovered or pressed. At a side, a click on the value edits it as a number: Enter or leaving commits (clamped and snapped), Escape cancels.',
			example: { Component: ValueDisplay, code: valueDisplay },
		},
		{
			title: 'Format',
			text: '`format` writes the value as the slider shows it and as screen readers hear it.',
			example: { Component: Format, code: format },
		},
		{
			title: 'Disabled',
			example: { Component: Disabled, code: disabled },
		},
		{
			title: 'Default',
			text: 'At the default size, the row holds the label and the value; `pips` draws a dot per step.',
			example: { Component: Default, code: defaultCode },
		},
		{
			title: 'Default — Scrubber',
			text: '`variant="scrubber"` drags anywhere in the row for a continuous value.',
			example: { Component: Scrubber, code: scrubber },
		},
		{
			title: 'Default — Format',
			example: { Component: DefaultFormat, code: defaultFormat },
		},
		{
			title: 'Default — Disabled',
			example: { Component: DefaultDisabled, code: defaultDisabled },
		},
	],
	design: `- A press on the track springs the thumb to the snapped point on the \`moderate\` spring, then follows the drag; a drag of the thumb itself follows the pointer at once, snapping to the step grid as it moves.
- Hovering the track previews the change: a band from the nearest thumb to the value a press there would land on, plus a bubble with that value. Where steps sit far enough apart, the bubble glides from step to step instead of jumping; with no room above, it keeps below the track.
- In a range, a press grabs the nearest thumb.
- On the \`track\` look, the value label's weight shifts toward semibold while the slider is hovered or pressed (100ms, tabular figures), so interaction shows without layout shift. Its click-to-edit field reserves the width of the widest value so nothing shifts.
- Step dots are masked out on the filled side of the track with a 2px feather and grow 1.25× while the slider is hovered.
- The default-size row uses a 2px handle line that darkens from rest to hover to focus; scrubber drags set the fill directly, while pips spring per snap.
- Hover reacts to a mouse, never to a touch.`,
	api: [
		{
			name: 'Slider',
			sdk: 'slider',
			props: [
				{
					name: 'label',
					type: 'string',
					description:
						'Visible label and the thumb\'s accessible name. The `track` look shows it before the value ("Volume: 40"), the rows inside the row. In a range each thumb is named "<label> minimum" / "<label> maximum".',
				},
				{
					name: 'thumbLabels',
					type: 'string[]',
					description:
						'Accessible names of the thumbs, one per value. Wins over the names `label` derives.',
				},
				{
					name: 'variant',
					type: "'track' | 'pips' | 'scrubber'",
					description:
						'The look. Default: `track` for a range, `steps`, `showSteps`, `showValue`, `valuePosition`, track styling, a vertical slider or `size="compact"`; `pips` otherwise.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'`compact` picks the `track` look when `variant` is not set, and pins the slider to that size step.',
				},
				{
					name: 'steps',
					type: 'number[]',
					description:
						'The values the slider takes, each at its numeric place; `min`, `max` and `step` are ignored.',
				},
				{
					name: 'showSteps',
					type: 'boolean',
					default: 'false',
					description:
						'A dot per step (or per `steps` entry) on the `track` look.',
				},
				{
					name: 'showValue',
					type: 'boolean',
					default: 'true',
					description: 'Shows the formatted value (`track` look).',
				},
				{
					name: 'valuePosition',
					type: "'left' | 'right' | 'top' | 'bottom' | 'tooltip'",
					default: "'left'",
					description: 'Where the `track` look shows the value.',
				},
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					description:
						"The focus ring's accent; the fill stays neutral. Omitted, it follows the region's brand.",
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description:
						"Ink for the value: the `track` look's fill, the rows' handle line.",
				},
				{
					name: 'hideFill',
					type: 'boolean',
					default: 'false',
					description:
						'Draws no fill: the track itself carries the meaning (a color rail).',
				},
				{
					name: 'thumbColor',
					type: 'string',
					description: "The knob's color on the `track` look (a CSS color).",
				},
				{
					name: 'thumbBorderColor',
					type: 'string',
					description:
						'A 1px edge around the knob on the `track` look (a CSS color).',
				},
				{
					name: 'trackStyles',
					type: 'StyleArg',
					description:
						'StyleX overrides for the visible shape (the pill, or the row): a gradient rail, for one.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the slider, composed after Glaze's.",
				},
			],
		},
	],
}

export default page
