import type { DocPageData } from '../types'

// The public face of docs/provenance.md: each upstream, what Glaze takes from
// it, its license. The pinned revisions and file mappings stay there.
const page: DocPageData = {
	intro: `Glaze unifies other people's good work. Each source below is credited
where Glaze uses it, and its license notice ships in the package (\`vendor/\`).
The pinned revisions and the files each one became are in
[provenance](https://github.com/celados/glaze/blob/main/docs/provenance.md).`,
	sections: [
		{
			title: 'Fluid Functionalism',
			text: `[fluidfunctionalism.com](https://www.fluidfunctionalism.com) ·
[mickadesign/fluid-functionalism](https://github.com/mickadesign/fluid-functionalism) ·
MIT © Micka Touillaud.

Glaze owes its entire visual craft to Fluid Functionalism: the tokens, surfaces
and shadows, sizes, shapes, type scale, spring motion system, fluid hover, and
the look and feel of every component it ships. Most of this site's writing about
them is FF's. Deepest thanks to Micka Touillaud for open-sourcing design work
of this caliber.

If you want to support his work and pair it with matching icons, take a look at
[Fluid Functionalism Icons](https://icons.fluidfunctionalism.com): Micka's
commercial set of 1,000+ optically adjusted icons in Sharp, Rounded, and Pill
corner styles, with the \`/fluid-functionalism-icons\` skill that teaches your
coding agent to draw new ones to match.`,
		},
		{
			title: 'UI SDK',
			text: `[ui-sdk.dev](https://ui-sdk.dev) · [vercel-labs/ui](https://github.com/vercel-labs/ui).

The behavior layer: every component's state, keyboard, focus, accessibility
and form participation. Glaze's parts and props are UI SDK's. The
[Sink](/sink) tiles are ported from the [UI SDK sink](https://ui-sdk.dev/sink)
(Apache-2.0): its primitives copied unchanged, its React shells rewritten in
Solid on Glaze components and tokens.`,
		},
		{
			title: 'Radix Colors',
			text: `[radix-ui/colors](https://github.com/radix-ui/colors) and the custom palette generator of
[radix-ui/website](https://github.com/radix-ui/website) · MIT © WorkOS.

Glaze's brand and gray scales are Radix Colors, and \`glaze palette\` ports Radix's generator to
turn any color into a scale.`,
		},
		{
			title: 'bklit charts',
			text: `[bklit-ui](https://github.com/bklit/bklit-ui) · MIT © uixmat, through the
TanStack Charts migration [bklit-tanstack-charts](https://github.com/toomingos/bklit-tanstack-charts-migration).

The sixteen charts.`,
		},
		{
			title: 'Effect UI',
			text: `[Poggen/fluid-effect-ui](https://github.com/Poggen/fluid-effect-ui) · MIT ©
Fluid Functionalism Foldkit.

Sparkline, radial and stat-flow charts, the chart guides, the metric card.`,
		},
		{
			title: 'beUI',
			text: `[starc007/ui-components](https://github.com/starc007/ui-components) · MIT.

The motion patterns: buttons, action swaps, card folder, notification stack,
expandable tabs and bars, the agent patterns, aspect ratio.`,
		},
		{
			title: 'ramka',
			text: `[arturbien/ramka](https://github.com/arturbien/ramka) · MIT © Artur Bień.

The lightbox and its gesture, zoom and view-transition engines.`,
		},
		{
			title: 'Libraries.dev',
			text: `[Jakubantalik/Libraries.dev](https://github.com/Jakubantalik/Libraries.dev) · MIT.

The thinking orb and border beam effects.`,
		},
		{
			title: 'Hairline UI',
			text: `[hairlineui.com](https://hairlineui.com/ui/video-player) · MIT © Hairline UI.

The hairline-to-filmstrip optical video player.`,
		},
		{
			title: 'shadcn/ui',
			text: `[shadcn-ui/ui](https://github.com/shadcn-ui/ui) · MIT © shadcn.

The visual reference for what FF does not cover: navigation menu, pagination.`,
		},
		{
			title: 'Pierre',
			text: `[pierre.co](https://pierre.co): [@pierre/words](https://github.com/pierrecomputer/pierre)
renders Glaze's Markdown, and [@pierre/highlights](https://diffs.com/docs#highlights)
highlights this site's code.`,
		},
	],
}

export default page
