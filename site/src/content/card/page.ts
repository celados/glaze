import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Compose from './examples/compose'
import compose from './examples/compose.tsx?code'
import Grid from './examples/grid'
import grid from './examples/grid.tsx?code'
import Outlined from './examples/outlined'
import outlined from './examples/outlined.tsx?code'
import Selected from './examples/selected'
import selected from './examples/selected.tsx?code'
import Separated from './examples/separated'
import separated from './examples/separated.tsx?code'
import playground from './playground'

const page: DocPageData = {
	intro:
		"shadcn's compositional card, dressed in Fluid Functionalism. Stacked, inline or a grid; borderless by default, with a fluid hover that previews where a click will land. `CardGroup` owns the layout, the hairlines between cards and the hover; `Card` and its parts hold the content.",
	sections: [
		{ title: 'Playground', playground },
		{
			title: 'Basic',
			text: 'An inline list: leading media, the header, a trailing action. `onClick` (or `href`) makes the whole card the target.',
			example: { Component: Basic, code: basic, stage: { padding: 'compact' } },
		},
		{
			title: 'Grid: 2-D fluid hover',
			text: '`columns` greater than 1 runs one hover across rows and columns: the card under the pointer lights, and the gaps light nothing.',
			example: { Component: Grid, code: grid, stage: { padding: 'compact' } },
		},
		{
			title: 'Outlined group',
			text: '`border="outlined"` draws one shared frame, rows split by hairlines. `CardMedia` takes a `logo` as well as an `icon`.',
			example: {
				Component: Outlined,
				code: outlined,
				stage: { padding: 'compact' },
			},
		},
		{
			title: 'Separated tiles',
			text: '`separated` gives each card its own shape with a gap between them. An inline card with a `CardImage` reflows its text and actions into a column beside the image.',
			example: {
				Component: Separated,
				code: separated,
				stage: { padding: 'compact' },
			},
		},
		{
			title: 'Fully yours — compose anything',
			text: 'A card on its own takes any parts: an image, `CardFeature` rows, a footer. `dismissible` adds a ✕ in the corner, revealed on hover or focus.',
			example: {
				Component: Compose,
				code: compose,
				stage: { padding: 'compact' },
			},
		},
		{
			title: 'Selected',
			text: '`selected` is a persistent fill on top of the hover, and its title takes the semibold weight. The group drops the hairlines around it so the fill reads clean.',
			example: {
				Component: Selected,
				code: selected,
				stage: { padding: 'compact' },
			},
		},
	],
	design: `- Cards are transparent and borderless by default: they sit on the surface around them and lean on hairline dividers and the fluid hover, not a drawn frame.
- Only clickable cards (\`onClick\` or \`href\`) take part in the hover: a highlight on an informational card would promise a click that has nowhere to land.
- With more than one column the hover runs across rows and columns; the gaps between cards light nothing.
- Hairlines drop next to the hovered or selected card so the fill reads clean. Where a bottom and a right hairline meet, the vertical one stops 1px short, so the crossing is not drawn twice and brighter than the grid.
- The title reserves its semibold width with an invisible copy and takes the weight only when \`selected\`; hover previews through the fill, not by bolding the label.
- A clickable card is a stretched link or button over the whole card, with footer actions and the dismiss control above it, so nothing interactive is nested. A disabled card drops the overlay entirely, so the keyboard cannot reach it either. The overlay's focus ring is drawn inset, inside the card's clip.
- The dismiss ✕ is hidden from the pointer as well as the eye until revealed, so it never swallows a tap meant for the card; over an image it sits on a blurred ground. Touch always shows it.
- \`CardImage\` is a 16:9 banner when stacked and a 160px square inline. Images and logos carry a 1px inset outline at 10% ink, so pale edges keep their shape without a border changing the box.
- \`CardMedia\`'s icon sits in a 32px tinted tile, so it reads as a media slot.`,
	api: [
		{
			name: 'CardGroup',
			description: 'A `<div>`; native attributes and handlers land on it.',
			props: [
				{
					name: 'orientation',
					type: "'card' | 'inline'",
					default: "'card'",
					description:
						'Each card stacked (media and header on top) or a row (leading media, trailing footer).',
				},
				{
					name: 'columns',
					type: 'number',
					default: '1',
					description: 'Grid columns. More than one turns on the 2-D hover.',
				},
				{
					name: 'border',
					type: "'none' | 'outlined'",
					default: "'none'",
					description:
						'Hairlines only, or one shared frame (one per card when `separated`).',
				},
				{
					name: 'separated',
					type: 'boolean',
					default: 'false',
					description:
						'Individually shaped cards with a gap instead of one block.',
				},
				{
					name: 'fluidHover',
					type: 'boolean',
					default: 'true',
					description: 'The highlight that previews where a click will land.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides on the group, composed after Glaze's.",
				},
			],
		},
		{
			name: 'Card',
			description:
				'A `<div>`; native attributes land on it. `children` are the parts below.',
			props: [
				{
					name: 'onClick',
					type: '() => void',
					description: 'Makes the whole card a target: a stretched button.',
				},
				{
					name: 'href',
					type: 'string',
					description: 'Makes the whole card a stretched link.',
				},
				{
					name: 'external',
					type: 'boolean',
					default: 'false',
					description: 'Opens `href` in a new tab.',
				},
				{
					name: 'label',
					type: 'string',
					description: 'Accessible name of the stretched link or button.',
				},
				{
					name: 'selected',
					type: 'boolean',
					default: 'false',
					description: 'Persistent selected fill and title weight.',
				},
				{
					name: 'disabled',
					type: 'boolean',
					default: 'false',
					description: 'Dims the card and removes its target.',
				},
				{
					name: 'dismissible',
					type: 'boolean',
					default: 'false',
					description: 'Shows a dismiss button in the corner.',
				},
				{
					name: 'dismissOnHover',
					type: 'boolean',
					default: 'true',
					description:
						'Keep the dismiss control hidden until the card is hovered or focused, where a pointer can hover. `false` always shows it.',
				},
				{
					name: 'onDismiss',
					type: '() => void',
					description: 'Runs when the dismiss button is pressed.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins this card to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides on the card, composed after Glaze's.",
				},
			],
		},
		{
			name: 'Parts',
			description:
				'`CardHeader` (title and description, with `CardAction` pinned top-right), `CardTitle`, `CardDescription`, `CardAction`, `CardContent`, `CardFooter` (the actions row, above the overlay so its buttons stay clickable) and `CardEyebrow` take children and a `styles` override.',
			props: [
				{
					name: 'CardMedia',
					type: '{ icon?, logo?, logoAlt?, size? }',
					description:
						'A leading icon in a 32px tinted tile, or a logo (a `[a, b]` tuple is a connected pair). `iconStyles` restyles the glyph.',
				},
				{
					name: 'CardImage',
					type: '{ src, alt? }',
					description:
						'A full-bleed image: a 16:9 banner stacked, a 160px square inline.',
				},
				{
					name: 'CardFeature',
					type: '{ icon?, title, description? }',
					description: 'An icon, title and description row for feature lists.',
				},
			],
		},
		{
			name: 'CardButton',
			description:
				'A footer action, self-contained (the card does not depend on a button component). Native attributes land on the `<button>`, or the `<a>` with `href`.',
			props: [
				{
					name: 'variant',
					type: "'primary' | 'secondary' | 'ghost' | 'link'",
					default: "'ghost'",
					description: 'The look.',
				},
				{
					name: 'href',
					type: 'string',
					description: 'Renders the action as a link.',
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'A glyph beside the label.',
				},
				{
					name: 'iconPosition',
					type: "'start' | 'end'",
					description: "The glyph's side; end for external links, else start.",
				},
				{
					name: 'external',
					type: 'boolean',
					default: 'false',
					description:
						'Opens `href` in a new tab and appends an outward arrow.',
				},
			],
		},
		{
			name: 'card(options)',
			description:
				'`@celados/glaze/stylex/card`: the card look as part functions on your own elements, e.g. an `<a>` root.',
			props: [],
		},
	],
}

export default page
