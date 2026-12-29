import type { DocPageData } from '../types'

import Colors from './examples/colors'
import colors from './examples/colors.tsx?code'
import Dot from './examples/dot'
import dot from './examples/dot.tsx?code'
import Ghost from './examples/ghost'
import ghost from './examples/ghost.tsx?code'
import Link from './examples/link'
import link from './examples/link.tsx?code'
import Sizes from './examples/sizes'
import sizes from './examples/sizes.tsx?code'
import Solid from './examples/solid'
import solid from './examples/solid.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Solid',
			text: 'The default: a tint of the color behind foreground text.',
			example: { Component: Solid, code: solid },
		},
		{
			title: 'Dot',
			text: 'A neutral outline with a colored dot; only the dot carries the color.',
			example: { Component: Dot, code: dot },
		},
		{
			title: 'Ghost',
			text: 'The dot and its label alone, with no outline and no side padding, so in a table the dot lines up with the column edge.',
			example: { Component: Ghost, code: ghost },
		},
		{
			title: 'Colors',
			text: "`color` is a status (`danger`, `success`, `warning`, `info`), `gray`, or a brand bundle imported from `@celados/glaze/tokens/brands/<name>.stylex`. FF's Tailwind hues map to the nearest brand: Emerald is Jade, Fuchsia is Plum. Omitted, a badge is gray.",
			example: { Component: Colors, code: colors },
		},
		{
			title: 'Sizes',
			text: '`size` pins one density step; omitted, the badge follows the size theme, so badges in a compact region shrink with it.',
			example: { Component: Sizes, code: sizes },
		},
		{
			title: 'On a link',
			text: 'The look is also a style function, `badge()` from `@celados/glaze/stylex/badge`: spread its parts on your own element, such as an `<a>` or a router link.',
			example: { Component: Link, code: link },
		},
	],
	design: `- A solid badge's tint is mixed at render time, \`color-mix(in srgb, color 15%, background)\`, behind foreground text, so one color serves light and dark and the text keeps its contrast on every hue.
- Solid gray takes the theme's neutral fill instead of a mixed tint, so it matches the other neutral fills.
- The dot variant keeps a neutral outline and foreground text; only the dot carries the color, at full strength, or the muted text color for gray.
- Ghost drops the outline and the side padding and inherits the text color, so in a table the label stays muted until its row lights.
- Two sizes on the size ladder: 24px tall with 12px type by default, 20px with 11px type compact.
- The label is trimmed to its letterforms (\`text-box: trim-both cap alphabetic\`); the height is fixed, so trimming only centers the letters. A squeezed badge ends in an ellipsis.
- Corners come from the shape theme, so badges follow the app's pill or rounded system.`,
	api: [
		{
			name: 'Badge',
			description:
				'A `<span>`; native attributes and handlers land on it. `children` is the label.',
			props: [
				{
					name: 'variant',
					type: "'solid' | 'dot' | 'ghost'",
					default: "'solid'",
					description:
						'A tint behind the label, an outline with a colored dot, or the dot and label alone.',
				},
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | brand bundle",
					default: "'gray'",
					description:
						'The accent. Text never takes it: it stays on the foreground.',
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'The tint and the dot come from step 12.',
				},
				{
					name: 'size',
					type: "'default' | 'compact'",
					description:
						'Pins the density step; omitted, the badge follows the size theme.',
				},
				{
					name: 'shape',
					type: 'ShapeName',
					description:
						'Pins the corners; omitted, the badge follows the shape theme.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description: "StyleX overrides for the root, composed after Glaze's.",
				},
			],
		},
		{
			name: 'badge(options)',
			description:
				'`@celados/glaze/stylex/badge`. Takes the same `variant`, `color`, `highContrast`, `size` and `shape`, and returns part functions: `root()`, `dot()` (for `dot` and `ghost`) and `label()`, each spreadable attributes. Extra StyleX styles passed to a part compose after its own.',
			props: [],
		},
	],
}

export default page
