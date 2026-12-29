import type { DocPageData } from '../types'

import Brands from './examples/brands'
import brands from './examples/brands.tsx?code'
import Color from './examples/color'
import color from './examples/color.tsx?code'
import Modes from './examples/modes'
import modes from './examples/modes.tsx?code'
import Scaling from './examples/scaling'
import scaling from './examples/scaling.tsx?code'
import Scoped from './examples/scoped'
import scoped from './examples/scoped.tsx?code'
import Shapes from './examples/shapes'
import shapes from './examples/shapes.tsx?code'

const page: DocPageData = {
	intro: `Every visual decision a theme may change is a StyleX variable in
\`@celados/glaze/tokens.stylex\`, grouped by what it decides. A theme is one
bundle per group, spread on an element: on the document root it themes the app,
on any subtree it themes that subtree. Groups are independent, so they compose
in any order, and every component, including ones added later, reads them.

| Group | What it holds | Stock themes |
| --- | --- | --- |
| \`colors\`, \`surfaces\`, \`shadows\`, \`layer\` | Neutral colors and hover tints, the 8-level surface and shadow ladders, raised roles | \`themes.light \\| dark \\| system\` (\`tokens/themes.stylex\`), or a gray (\`tokens/grays/<id>.stylex\`) |
| \`brand\`, \`brandScale\` | Brand roles on a 12-step scale | \`brandDefault\` (\`tokens/themes.stylex\`), 25 Radix accents (\`tokens/brands/<id>.stylex\`) |
| \`danger\`, \`success\`, \`warning\`, \`info\` | Status roles | Carried by every mode bundle |
| \`shape\` | Corner radii by role | \`shapes.none \\| small \\| rounded \\| large \\| pill \\| sharp\` (\`tokens/shapes.stylex\`) |
| \`size\` | Control height, padding, gaps, icon size, the type roles | \`sizes.default \\| compact\` (\`tokens/sizes.stylex\`) |
| \`scaling\` | One unit every scaled length multiplies | \`scalings['90%' … '110%']\` (\`tokens/scaling.stylex\`) |
| \`spacing\`, \`typography\` | The page rhythm and the nine-step type scale | — |
| \`font\` | Families and the weight pairs | — |
| \`motion\` | The spring tiers and CSS durations | \`motionTheme()\` ([Motion](/docs/motion)) |`,
	sections: [
		{
			title: 'Apply a theme',
			text: `Spread one bundle per group on \`<html>\` or \`<body>\`. Popups open in the
browser's top layer inside the element that opened them, so they inherit the
theme of wherever they open.

\`\`\`tsx
import * as violet from '@celados/glaze/tokens/brands/violet.stylex'
import { sizes } from '@celados/glaze/tokens/sizes.stylex'
import { themes } from '@celados/glaze/tokens/themes.stylex'
import * as stylex from '@stylexjs/stylex'

<html {...stylex.props(...themes.system, ...violet.system, ...sizes.compact)}>
\`\`\`

The same bundles on a subtree retheme only that subtree: a compact toolbar, a
dark panel, a pill-shaped card.`,
			example: { Component: Scoped, code: scoped },
		},
		{
			title: 'Modes',
			text: `A mode bundle swaps colors, surfaces and the shadow ladder together; dark
shadows are a different recipe, not a color swap. \`themes.light\` and
\`themes.dark\` pin a mode. \`themes.system\` holds both as
\`light-dark(<light>, <dark>)\` and follows the element's \`color-scheme\`: give
the root \`colorScheme: 'light dark'\` to follow the OS, or let a theme switcher
write \`light\` or \`dark\` on \`<html>\` before paint. Nothing waits for
hydration, so the server already paints the right mode. \`light-dark()\` needs
Chrome 123, Firefox 120 or Safari 17.5.`,
			example: { Component: Modes, code: modes },
		},
		{
			title: 'Brand and gray',
			text: `A brand is a whole 12-step scale (Radix Colors' model), and components read
roles mapped onto its steps: \`primary\` (step 9), \`primaryHover\` (10),
\`text\` (11), \`soft\`, \`border\`, \`focusRing\`, \`controlOn\`. One choice
recolors every accent-tinted part together while neutral surfaces stay neutral.
With no brand (\`brandDefault\`) Glaze is Fluid Functionalism exactly: ink
primary actions and one accent, #6B97FF, for the switch and the focus ring.

A brand marks state; it never fills a selection. Hovered, selected and checked
rows, a selected tab and a slider's fill stay neutral (\`colors.hover\`,
\`colors.active\`); the brand goes on marks: the primary button, a checked
control, the switch, the focus ring.

A gray replaces the mode bundle: \`slate.dark\` in place of \`themes.dark\`.
\`mauve\`, \`slate\`, \`sage\`, \`olive\` and \`sand\` keep FF's ladder and take
that Radix gray's temperature; pair them as Radix does (slate with blue, mauve
with violet, sage with teal, olive with green, sand with amber).`,
			example: { Component: Brands, code: brands },
		},
		{
			title: 'Per-component color',
			text: `Accent-capable components and their style functions take \`color\` and
\`highContrast\`. \`color\` is a status (\`danger\`, \`success\`, \`warning\`,
\`info\`), \`'gray'\` for ink beside brand actions, or a brand bundle the app
imported (\`blue.system\`), never an id string, so naming a color loads only that
brand's CSS. \`highContrast\` draws the solid fill on step 12.`,
			example: { Component: Color, code: color },
		},
		{
			title: 'Shapes',
			text: `Radius levels follow Radix Themes' scale: \`none\`, \`small\` (0.75×),
\`rounded\` (FF, the default), \`large\` (1.5×), plus FF's capsule \`pill\` and
\`sharp\` (every radius 1px). A level scales every \`shape\` role, so one spread
re-corners the whole app. Switch thumbs, slider thumbs and avatars stay round at
every level except \`sharp\`. A \`shape\` option pins one component:
\`button({ shape: 'pill' })\`.`,
			example: { Component: Shapes, code: shapes },
		},
		{
			title: 'Scaling',
			text: `\`scalings\` follows Radix Themes: 90%, 95%, 100% (the default), 105% and
110%. Every scaled length is \`calc(<n> * scaling.unit)\`, and a level only sets
that unit, so space, type, radii and density grow as one. Density and scaling
multiply: a compact control at 110% is 28px × 1.1.

Apply scaling on the root. A custom property resolves where it is declared, so a
nested region with its own level spreads its \`sizes\` and \`shapes\` bundles
again beside it; \`scalings[…]\` already restates space and type.`,
			example: { Component: Scaling, code: scaling },
		},
		{
			title: 'Space and type',
			text: `The page rhythm and the type scale are Glaze's, so an app does not invent its
own. Both are Radix Themes' nine-step model, read in the app's own StyleX:

\`\`\`tsx
import { spacing, typography } from '@celados/glaze/tokens.stylex'

const styles = stylex.create({
  section: { padding: spacing.space5, display: 'grid', gap: spacing.space3 },
  title: {
    fontSize: typography.fontSize8,
    lineHeight: typography.lineHeight8,
    letterSpacing: typography.letterSpacing8,
  },
})
\`\`\`

| Step | \`space\` | \`fontSize\` | \`lineHeight\` | \`letterSpacing\` |
| --- | --- | --- | --- | --- |
| 1 | 4px | 10px | 12px | 0.0025em |
| 2 | 8px | 11px | 14px | 0.0025em |
| 3 | 12px | 12px | 16px | 0.0025em |
| 4 | 16px | 13px | 20px | 0 |
| 5 | 24px | 14px | 20px | 0 |
| 6 | 32px | 16px | 22px | 0 |
| 7 | 40px | 20px | 28px | -0.005em |
| 8 | 48px | 28px | 34px | -0.0075em |
| 9 | 64px | 60px | 60px | -0.025em |

The spaces are Tailwind's 4px grid steps FF writes; the sizes are FF's own, with
Radix's 60px hero as step 9. For text inside an interface, use the roles of
\`text()\` ([Typography](/docs/typography)); these steps are for an app's own
ladder. There are no layout components: the tokens are the whole surface.`,
		},
		{
			title: 'App tokens',
			text: `Product semantics stay in the app: a highlight color, a marketing ladder, a
CTA height. Define them with \`stylex.defineVars\` in the app's own
\`*.stylex.ts\`, colors as \`light-dark()\` pairs so they follow the mode with the
\`system\` bundles:

\`\`\`ts
// src/tokens.stylex.ts
export const site = stylex.defineVars({
  highlight: 'light-dark(#eef0ff, #171b33)',
  hero: 'clamp(44px, 7.2vw, 88px)',
})
\`\`\`

An app whose brand is not a Radix accent supplies a scale, not roles: take the 12
steps, 12 alpha steps and contrast from
[Radix's custom color tool](https://www.radix-ui.com/colors/custom) into
\`createTheme(brandScale, …)\` and apply it with the stock \`brandRoles\`
(\`tokens/brand-roles.stylex\`) on the same element. Its own neutrals work the
same way: a \`grayScale\` theme with \`grayRoles\` (\`tokens/gray-roles.stylex\`) in
place of \`themes\`.

A theme restates its whole group: \`createTheme(group, …)\` resets every key it
leaves out to the group's light default, so apply complete bundles, never a
partial theme over a mode.`,
		},
		{
			title: 'Theme or styles?',
			text: `Use a theme when the decision is a role ("our buttons are pill", "our brand
is violet", "success is teal"): it reaches every component. Use a component's
\`styles\` for one instance's layout. A look an app needs beyond the tokens,
variants and documented props is a Glaze change, not a patch of a component's
internals.

StyleX writes every theme of each module an app imports into its stylesheet, used
or not, so each stock group is its own module: an app pays only for what it
applies. \`@celados/glaze/tokens/catalog\` gathers every brand and gray for theme
pickers (about 90 KB); an app that applies a known theme never imports it.`,
		},
	],
	api: [
		{
			name: 'themes',
			description:
				'`@celados/glaze/tokens/themes.stylex` (also `@celados/glaze/tokens`). Mode bundles: colors, surfaces, shadows, the page surface scope and the status roles.',
			props: [
				{
					name: 'light',
					type: 'StyleXStyles[]',
					description:
						'FF light. Restates the defaults, so a nested region can switch back.',
				},
				{ name: 'dark', type: 'StyleXStyles[]', description: 'FF dark.' },
				{
					name: 'system',
					type: 'StyleXStyles[]',
					description:
						'Both modes as `light-dark()`, following `color-scheme`. Leaves `colors.scheme` unset.',
				},
			],
		},
		{
			name: 'brandDefault',
			description:
				"`@celados/glaze/tokens/themes.stylex`. FF's own brand, a bundle like every brand (its palette and the page roles; spread it): ink primary actions and the #6B97FF accent. It has no scale, so a tint or solid region needs a brand module.",
			props: [],
		},
		{
			name: 'tokens/brands/<id>.stylex',
			description:
				'One module per Radix accent: gold, bronze, brown, yellow, amber, orange, `blood-orange`, red, `rose`, crimson, pink, plum, purple, violet, iris, indigo, blue, cyan, teal, jade, green, grass, lime, mint, sky. Import it as a namespace: `import * as blue from …`.',
			props: [
				{
					name: 'light | dark | system',
					type: 'StyleXStyles[]',
					description: 'The scale with `brandRoles`, for one mode or both.',
				},
				{
					name: 'scaleLight | scaleDark | scaleSystem',
					type: 'Theme',
					description: 'The bare scale, without the roles.',
				},
			],
		},
		{
			name: 'tokens/grays/<id>.stylex',
			description:
				'`mauve`, `slate`, `sage`, `olive`, `sand`: mode bundles that replace `themes`.',
			props: [
				{
					name: 'light | dark | system',
					type: 'StyleXStyles[]',
					description: 'The tinted mode bundle.',
				},
			],
		},
		{
			name: 'shapes',
			description: '`@celados/glaze/tokens/shapes.stylex`.',
			props: [
				{
					name: 'none | small | rounded | large | pill | sharp',
					type: 'StyleXStyles[]',
					default: 'rounded',
					description: 'A radius level for every `shape` role.',
				},
			],
		},
		{
			name: 'sizes',
			description:
				'`@celados/glaze/tokens/sizes.stylex`. See [Sizes](/docs/sizes).',
			props: [
				{
					name: 'default | compact',
					type: 'StyleXStyles[]',
					default: 'default',
					description:
						'36px or 28px controls, and everything that steps with them.',
				},
			],
		},
		{
			name: 'scalings',
			description: '`@celados/glaze/tokens/scaling.stylex`.',
			props: [
				{
					name: "'90%' | '95%' | '100%' | '105%' | '110%'",
					type: 'StyleXStyles[]',
					default: "'100%'",
					description:
						'Sets `scaling.unit` and restates the space and type ladders against it.',
				},
			],
		},
		{
			name: 'colorStyles',
			description:
				"`@celados/glaze/tokens`. The helper Glaze's components spread for `color` and `highContrast`; use it on your own.",
			props: [
				{
					name: 'color',
					type: "'danger' | 'success' | 'warning' | 'info' | 'gray' | ColorBundle",
					description: "Omitted, the region's brand.",
				},
				{
					name: 'highContrast',
					type: 'boolean',
					default: 'false',
					description: 'Step 12 for the solid fill and text.',
				},
			],
		},
	],
}

export default page
