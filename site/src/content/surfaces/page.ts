import type { DocPageData } from '../types'

import ColorPicker from './examples/color-picker'
import colorPicker from './examples/color-picker.tsx?code'
import Corners from './examples/corners'
import corners from './examples/corners.tsx?code'
import Elevated from './examples/elevated'
import elevated from './examples/elevated.tsx?code'
import Invite from './examples/invite'
import invite from './examples/invite.tsx?code'
import Ladder from './examples/ladder'
import ladder from './examples/ladder.tsx?code'
import Levels from './examples/levels'
import levels from './examples/levels.tsx?code'
import Problem from './examples/problem'
import problem from './examples/problem.tsx?code'
import Substrate from './examples/substrate'
import substrate from './examples/substrate.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'The problem',
			text: `In light mode, we use shadow behind white surfaces to signify elevation. In
dark mode, we use progressively lighter backgrounds instead.

But traditional components have a fixed background: a dropdown often ends up
the same color as the dialog it sits in. That makes your interface look like
this:`,
			example: {
				Component: Problem,
				code: problem,
				stage: { padding: 'none' },
				theme: 'dark',
			},
		},
		{
			title: 'The solution',
			text: `Three pieces: tokens, substrate context, and the primitive.

Eight bg/shadow pairs, \`surfaces.surface1…8\` and \`shadows.shadow1…8\`. Light
mode flattens to white after step 2 (shadow alone carries elevation). Dark mode
keeps adding white-opacity plus a layered shadow recipe. \`surface({ level })\`
gives your own element a level's background and shadow.`,
			example: {
				Component: Ladder,
				code: ladder,
				stage: { padding: 'compact' },
				theme: 'dark',
			},
		},
		{
			title: 'Substrate',
			text: `Each container knows its own level and tells whatever opens inside. A popover
on the page and the same popover inside a dialog both end up at the right
depth, without anything passed between them.

Glaze's popups do this themselves: a popover sits two levels above where it
opens, a dialog four. The level travels two ways: the \`layer\` roles
(\`layer.popover\`, \`layer.dialog\`) re-pointed by a \`surfaceScope\` theme on the
container, and the \`SurfaceProvider\` context (\`@celados/glaze/surface\`) for
code that needs the number, as the menu panels here do.`,
			example: {
				Component: Substrate,
				code: substrate,
				stage: { padding: 'compact' },
				theme: 'dark',
			},
		},
		{
			title: 'Elevated',
			text: `Wrap a panel and the background settles at the level it belongs to. The
shadow doesn't change, so a popover still reads as a popover three layers down.

Glaze has no \`Elevated\` part: a panel of your own reads \`useSurface()\`, takes
\`surface({ level, scope: true })\` and provides its level to what it holds.
Pass \`shadow\` to pin the shadow's weight, \`surface({ level: 7, shadow: 3 })\`.`,
			example: {
				Component: Elevated,
				code: elevated,
				stage: { padding: 'compact' },
				theme: 'dark',
			},
		},
		{
			title: 'Move through levels',
			text: 'Drag both knobs to choose which slice of the ladder to nest. Each layer lifts a single step off the one it sits in, whether you span two levels or all eight.',
			example: {
				Component: Levels,
				code: levels,
				stage: { padding: 'compact' },
				theme: 'dark',
			},
		},
		{
			title: 'Nested corners',
			text: `Closely nested rounded surfaces use concentric corners: inner radius =
max(0, outer radius − inset − border). The shipped pair, \`shape.container\`
(12px) around \`shape.bg\` (8px), is for a 4px inset; any other inset computes
its own. Past 24px, with uneven gaps, or when the inner part does not reach the
corner, tune by eye.`,
			example: { Component: Corners, code: corners },
		},
		{
			title: 'Invite dialog',
			text: 'Dialog at surface 5, role picker at surface 7: no props passed between them.',
			example: {
				Component: Invite,
				code: invite,
				stage: { padding: 'none' },
				theme: 'dark',
			},
		},
		{
			title: 'Color picker',
			text: 'The format dropdown sits one level above the picker panel.',
			example: {
				Component: ColorPicker,
				code: colorPicker,
				stage: { padding: 'compact' },
				theme: 'dark',
			},
		},
	],
	design: `- Eight surface levels, each paired 1:1 with a shadow. Light: #FAFAFA, #FCFCFC, then #FFFFFF from level 3 up. Dark: #171717, #1E1E1E, #252525, #2C2C2C, #333333, #3A3A3A, #414141, #484848.
- Light shadows stack drops at 6% black, one more drop per level, behind a 1px ring. Dark shadows are a different recipe: an inset white highlight and ring over 18% black drops.
- Conventional offsets: +2 for a dropdown, popover or select menu, +4 for a dialog. A level is clamped to 8, so a deep stack still resolves to a real surface.
- Hover and selected are overlays of the theme's ink, not fixed colors, so they read on any level: light 4% and 7% black, dark 6% and 10% white (\`colors.hover\`, \`colors.active\`).
- One accent carries the brand on surfaces: focus rings, the switch track, drag-over and swatch rings. Hover and selected stay neutral.
- Do not add borders or tints to make a light-mode card pop; pick the level.`,
	api: [
		{
			name: 'surface(options, ...styles)',
			description:
				"`@celados/glaze/stylex/surface`. A level's background and shadow as `{ class, style }` for your own element; extra StyleX styles compose after.",
			props: [
				{
					name: 'level',
					type: 'number',
					description: 'The level on the ladder, 1 (the page) to 8. Clamped.',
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
						'Also apply `surfaceScope[level]`, so popups opened inside resolve their level from this one.',
				},
			],
		},
		{
			name: 'SurfaceProvider',
			description:
				'`@celados/glaze/surface`. Sets the substrate level for a subtree; `useSurface()` reads it (1 when nothing provides one), `useSurfaceScope()` the matching `layer` theme.',
			props: [
				{
					name: 'value',
					type: 'number',
					description:
						"The level the children sit on. Fixed for the part's lifetime.",
				},
			],
		},
		{
			name: 'Tokens',
			description:
				'`@celados/glaze/tokens.stylex`; `surfaceScope` from `@celados/glaze/tokens`.',
			props: [
				{
					name: 'surfaces.surface1…8',
					type: 'color',
					description: 'The background ladder.',
				},
				{
					name: 'shadows.shadow1…8',
					type: 'box-shadow',
					description: 'The paired shadows.',
				},
				{
					name: 'layer.raised | popover | dialog',
					type: 'color',
					description: 'Offsets 1, 2 and 4 above the current scope.',
				},
				{
					name: 'surfaceScope[1…8]',
					type: 'Theme',
					description:
						'Re-points the `layer` roles for a region whose own surface is that level.',
				},
			],
		},
	],
}

export default page
