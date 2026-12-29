import type { DocPageData } from '../types'

import Button from './examples/button'
import button from './examples/button.tsx?code'
import Color from './examples/color'
import color from './examples/color.tsx?code'
import Fallback from './examples/fallback'
import fallback from './examples/fallback.tsx?code'
import Group from './examples/group'
import group from './examples/group.tsx?code'
import Sizes from './examples/sizes'
import sizes from './examples/sizes.tsx?code'

const page: DocPageData = {
	intro:
		"A person or team on UI SDK's Avatar: the picture once it loads, initials until then or if it fails. `name` is the image's `alt` and hidden text beside the initials, so assistive technology reads it in either state.",
	sections: [
		{
			title: 'Sizes',
			text: '`sm` is 20px, `md` the control height of the size theme (so an avatar beside a button lines up with it), `lg` 48px.',
			example: { Component: Sizes, code: sizes },
		},
		{
			title: 'Fallback',
			text: 'With no `src`, or while it loads, or after it fails, the initials show: the first letters of the first two words of `name`, or `initials`.',
			example: { Component: Fallback, code: fallback },
		},
		{
			title: 'Group',
			text: '`avatarStyle().group()` on a wrapper, and `stacked` on each avatar, overlaps them; a last avatar with `initials="+3"` counts the rest.',
			example: { Component: Group, code: group },
		},
		{
			title: 'Color',
			text: 'The initials tile is muted ink by default; `color` tints it with a status or an imported brand bundle.',
			example: { Component: Color, code: color },
		},
		{
			title: 'As a button',
			text: '`render` swaps the host element, so an avatar that opens a profile is a real `<button>`, named by `name` while the image loads.',
			example: { Component: Button, code: button },
		},
	],
	design: `- FF has no avatar component; it draws one inline in its sidebar. Glaze keeps that look: a round image with a 1px inset outline at 10% ink, the same edge as file thumbnails and card media, and an initials tile in muted ink.
- \`md\` follows the size theme's control height; \`sm\` (20px, FF's sidebar size) and \`lg\` (48px) are fixed.
- Initials stay a little under half the box: 8px at \`sm\`, 0.4 of the control height at \`md\`, 18px at \`lg\`.
- In a group each avatar after the first overlaps the one before by 8px and is ringed 2px in the page color, so the edges read apart.
- The image keeps UI SDK's hidden state until it has loaded, and the fallback is mounted only while no image is, so a slow picture never flashes a broken frame.`,
	api: [
		{
			name: 'Avatar',
			sdk: 'avatar',
			props: [
				{
					name: 'name',
					type: 'string',
					description:
						"The person's or team's name: the image's `alt`, and hidden text beside the initials.",
				},
				{
					name: 'src',
					type: 'string',
					description:
						'The picture. Omitted, while it loads or after it fails, the initials show.',
				},
				{
					name: 'initials',
					type: 'string',
					description:
						"The tile's text; omitted, the first letters of the first two words of `name`.",
				},
				{
					name: 'size',
					type: "'sm' | 'md' | 'lg'",
					default: "'md'",
					description: '20px, the control height, or 48px.',
				},
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					description:
						"The initials tile's accent. Omitted or `'gray'`, muted ink.",
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'The tint comes from step 12.',
				},
				{
					name: 'stacked',
					type: 'boolean',
					description:
						'In a row of overlapping avatars (`avatarStyle().group()` around them).',
				},
				{
					name: 'fallbackDelay',
					type: 'number',
					description: 'Milliseconds before the initials show.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the root, composed after Glaze's.",
				},
				{
					name: 'children',
					type: '—',
					description:
						'Withheld: Glaze renders the image and the fallback. Other image attributes (`srcset`, `loading`) use `@ui-sdk/solid/avatar` directly.',
				},
			],
		},
	],
}

export default page
