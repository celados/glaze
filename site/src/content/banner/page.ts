import type { DocPageData } from '../types'

import Actions from './examples/actions'
import actions from './examples/actions.tsx?code'
import Dismiss from './examples/dismiss'
import dismiss from './examples/dismiss.tsx?code'
import Fixed from './examples/fixed'
import fixed from './examples/fixed.tsx?code'
import Icon from './examples/icon'
import icon from './examples/icon.tsx?code'
import Statuses from './examples/statuses'
import statuses from './examples/statuses.tsx?code'
import playground from './playground'

const page: DocPageData = {
	intro:
		'A status message: 1 colored icon, a title, an optional description and up to 3 actions. `Banner` owns the status color, the glyph and the dismiss button; `BannerTitle`, `BannerDescription` and `BannerActions` fill the text column.',
	sections: [
		{ title: 'Playground', playground },
		{
			title: 'Statuses',
			text: '5 statuses, 2 contrasts. Low colors only the icon; high washes the whole banner.',
			example: { Component: Statuses, code: statuses },
		},
		{
			title: 'Actions',
			text: '3 variants. Primary sits at the edge next to a one-line title, and leads under a description. Write primary first: tab order follows the markup.',
			example: { Component: Actions, code: actions },
		},
		{
			title: 'Fixed',
			text: '`variant="fixed"` runs edge to edge under your header. Scroll the content: the bar stays put. Press ✕: it closes and the content slides up.',
			example: { Component: Fixed, code: fixed, replay: true },
		},
		{
			title: 'Custom icon',
			text: '`icon` swaps in any icon, drawn in the status color.',
			example: { Component: Icon, code: icon },
		},
		{
			title: 'Confirmation',
			text: "A banner that asks a yes or no question before something runs, such as an agent's tool call: approve or deny, and the answer takes the buttons' slot. In Glaze it is a pattern you copy in, built on Banner: [Confirmation](/docs/patterns/confirmation).",
		},
		{
			title: 'Dismiss',
			text: "`dismissible` adds the ✕. Uncontrolled, it hides the banner on its own; pass `open` and `onDismiss` to bring it back. Closing collapses the banner's height, so the content below slides up, and a closed banner stays in the page, hidden and inert.",
			example: { Component: Dismiss, code: dismiss },
		},
	],
	design: `- Contrast puts the status color in one place at a time. \`low\` sets every status on the same neutral hover fill and colors only the icon; \`high\` washes the banner in the status scale's soft tint (8% of the ink for the neutral default, because grey reads darker than a hue at the same mix). There is no solid fill: the status color never sits behind the text at full strength.
- Both fills are translucent, so an inline banner takes on the surface under it. The fixed bar paints the same fill over the opaque page background, so the page scrolling under it never shows through.
- The 4 colored statuses get filled glyphs (a circle or triangle in the status color, the mark cut out in the page color), so they stay filled whatever icon set the app uses. The neutral default uses an outline info icon, and \`icon\` draws any icon as an outline in the status color.
- The title is semibold on the foreground, and so is the description, in regular: muted text drops under 4.5:1 on the tinted and neutral fills, and the weight already separates the two.
- Every part sits on one 4-column grid (icon, text, actions, ✕), so layout is pure CSS: actions trail a title-only banner and drop under the text when there is a description or the banner is narrower than 24rem (a container query).
- The icon box is one title line tall (20px, 18px compact). A title-only banner centers the icon, actions and ✕ on the text; a description aligns them to its first line.
- The inset is even on all 4 sides (16px, 12px compact). Trailing actions and the ✕ are 28px targets pulled into the padding, so a one-line banner keeps the same height with or without actions.
- An action is the library button at its compact size; its secondary is a see-through tint that darkens (or, in dark mode, lightens) whatever fill the banner has.
- The fixed variant is \`position: sticky; top: 0\`, not \`fixed\`: it takes its own height and pushes the content down instead of covering it. It runs edge to edge with square corners and no border.
- The space and the banner move separately, all in CSS. Appear: the row opens on twice the moderate spring (0.32s, no bounce); a fast tier later the banner fades in and grows from 60% on the slow spring. Dismiss: the row closes over twice the moderate exit (0.24s, ease-in-out) while the banner shrinks to 60% and fades within its first half, so it is gone before the row cuts it.
- A fixed bar slides down into its opening row and up out of its closing one instead of shrinking.
- The row is a one-row grid whose track runs between \`0fr\` and \`1fr\`: at rest it is exactly the content height, so a rewrap never waits on a measurement. In a flex or grid column, the closed banner gives back the column's gap, so the content below never jumps.
- Reduced motion keeps the fades on the fast tier, drops the scale and the slide, and snaps the row.
- When a banner closes with keyboard focus inside, focus moves to the next focusable element after it (else the one before). Errors and warnings are \`role="alert"\` and interrupt a screen reader; the rest are \`role="status"\`.`,
	api: [
		{
			name: 'Banner',
			props: [
				{
					name: 'status',
					type: "'default' | 'info' | 'success' | 'warning' | 'error'",
					default: "'default'",
					description: 'Sets the color and the icon.',
				},
				{
					name: 'contrast',
					type: "'low' | 'high'",
					default: "'low'",
					description:
						'`low` colors only the icon; `high` washes the whole banner.',
				},
				{
					name: 'variant',
					type: "'inline' | 'fixed'",
					default: "'inline'",
					description:
						'`fixed` spans the full width and sticks to the top of its scroll container.',
				},
				{
					name: 'icon',
					type: 'IconComponent',
					description: 'Replaces the status icon, drawn in the status color.',
				},
				{
					name: 'dismissible',
					type: 'boolean',
					default: 'false',
					description: 'Shows a ✕ button.',
				},
				{
					name: 'onDismiss',
					type: '() => void',
					description: 'Called when the ✕ is pressed.',
				},
				{
					name: 'dismissLabel',
					type: 'string',
					default: "'Dismiss'",
					description: 'Accessible name of the ✕.',
				},
				{
					name: 'open',
					type: 'boolean',
					description:
						'Controls visibility. Without it, the ✕ hides the banner.',
				},
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					description: 'The accent, in place of the one `status` implies.',
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'Step 12 for the glyph and the wash.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the banner to one density step; omitted, it follows the size theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides on the banner, composed after Glaze's.",
				},
			],
		},
		{
			name: 'BannerTitle / BannerDescription / BannerActions',
			description:
				"The message, the optional text under it, and up to 3 `BannerAction`s. Each takes `styles` and its element's attributes.",
			props: [],
		},
		{
			name: 'BannerAction',
			props: [
				{
					name: 'variant',
					type: "'primary' | 'secondary' | 'ghost'",
					default: "'secondary'",
					description: 'The button style.',
				},
				{
					name: 'href',
					type: 'string',
					description:
						"Renders a link with the action's look instead of a button.",
				},
				{
					name: 'external',
					type: 'boolean',
					default: 'false',
					description: 'Opens the link in a new tab.',
				},
				{
					name: 'leadingIcon / trailingIcon',
					type: 'IconComponent',
					description: 'An icon before or after the label.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides on the action, composed after Glaze's.",
				},
			],
		},
	],
}

export default page
