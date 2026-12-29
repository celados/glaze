import type { DocPageData } from '../types'

import Ladder from './examples/ladder'
import ladder from './examples/ladder.tsx?code'
import RaisedPart from './examples/raised-part'
import raisedPart from './examples/raised-part.tsx?code'

const page: DocPageData = {
	intro:
		'Every raised part (a menu, a popover, a dialog, a toast) sits on a ladder of 8 surface levels, 1 being the page. Raised parts never hard-code a level: they read the level they open on with `useSurface()` and rise relative to it, so a menu inside a dialog lands above the dialog with no props passed. `SurfaceProvider` tells the parts inside a raised element where they sit.',
	sections: [
		{
			title: 'The ladder',
			text: '`surface({ level })` from `@celados/glaze/stylex/surface` gives any element the background and shadow of a level. In light mode the color changes only twice and the shadow carries the elevation; in dark mode each step is lighter.',
			example: { Component: Ladder, code: ladder },
		},
		{
			title: 'A raised part of your own',
			text: 'Read the substrate with `useSurface()`, paint the element a few levels higher with `surface({ level, scope: true })`, and provide that level to its children. A Popover opened inside then rises from the panel, not from the page. The context crosses portals, so a menu portaled to `<body>` from inside a dialog still lands one step higher.',
			example: { Component: RaisedPart, code: raisedPart },
		},
	],
	design: `- Eight surface levels, each paired 1:1 with a shadow recipe. Light mode has only two color steps (#FAFAFA for the page, #FCFCFC) and flattens to #FFFFFF from level 3 up: the shadow alone carries elevation. Dark mode is an even ladder from #171717 to #484848.
- The failure it prevents: a dropdown that hard-codes its background ends up on the same color as the dialog it opens in, and its body melts into the dialog.
- A part computes its own level as the substrate plus an offset, capped at 8, and provides it again, so further nesting walks up the ladder on its own.
- Conventional offsets: 2 for a popover, a hover card or a menu; 4 for a dialog or a drawer.
- The shadow can be decoupled from the background (\`shadow\`): a popover keeps the level-3 shadow at any depth, so it still reads as a popover three layers down.
- Hover and selected states are overlays relative to the surface, not fixed colors, so they work at any elevation.
- \`scope: true\` also re-points the surface roles for what the element contains, so borders and fills inside resolve against it.`,
	api: [
		{
			name: 'SurfaceProvider',
			description:
				"Provides the level its children sit on. The level is fixed for the provider's lifetime.",
			props: [
				{
					name: 'value',
					type: 'number',
					description: 'The level, clamped to 1–8.',
				},
			],
		},
		{
			name: 'useSurface()',
			description:
				'Returns the level the caller sits on: 1 (the page) when nothing provides one.',
			props: [],
		},
		{
			name: 'surface(options, ...styles)',
			description:
				'From `@celados/glaze/stylex/surface`: the background and shadow of a level as spreadable attributes (`class`, `style`). Extra StyleX styles compose after and win.',
			props: [
				{
					name: 'level',
					type: 'number',
					description:
						"The element's own level (1 is the page), clamped to 1–8.",
				},
				{
					name: 'shadow',
					type: 'number',
					description: "The shadow's level; omitted, the same as `level`.",
				},
				{
					name: 'scope',
					type: 'boolean',
					default: 'false',
					description:
						'Also set the surface scope to `level`, so parts inside resolve their borders and fills against this one.',
				},
			],
		},
	],
}

export default page
