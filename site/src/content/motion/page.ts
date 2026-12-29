import type { DocPageData } from '../types'

import Exits from './examples/exits'
import exits from './examples/exits.tsx?code'
import Retune from './examples/retune'
import retune from './examples/retune.tsx?code'
import Tiers from './examples/tiers'
import tiers from './examples/tiers.tsx?code'
import Tokens from './examples/tokens'
import tokens from './examples/tokens.tsx?code'
import Weight from './examples/weight'
import weight from './examples/weight.tsx?code'

const page: DocPageData = {
	sections: [
		{
			title: 'Three speeds',
			text: `All animations come from one of three springs. Hover states and small
toggles use \`fast\`. Dropdowns and tabs use \`moderate\`. Dialogs and drawers
use \`slow\`. No component invents its own timing, so things you've never
thought about together will move at the same pace. \`moderate\` is critically
damped: it lands exactly with no overshoot, so it also carries panels that must
settle precisely, such as the segmented control's pill.

JavaScript animators read the tiers as data from \`fluidSpring\`
(\`@celados/glaze/springs\`). CSS reads the \`motion\` tokens: each tier's spring
as a \`linear()\` curve (\`<tier>SpringEasing\` over \`<tier>SpringDuration\`),
which is how popups enter and the switch thumb moves, and the plain tier time
(\`<tier>Duration\`) for a transition that cannot spring.`,
			example: { Component: Tiers, code: tiers, replay: true },
		},
		{
			title: 'Slow in, faster out',
			text: `Both modals open on \`slow\`. The only difference is the close: the left
exits as slowly as it came in, the right on \`slow\`'s exit tween
(\`fluidSpring.slow.exit\`), one tier faster. Toggle the left one first. That
slight drag on the way out is exactly what you're trying to avoid.`,
			example: { Component: Exits, code: exits, stage: { minHeight: 320 } },
		},
		{
			title: 'All tokens',
			text: `Click a track to see it. The ball enters right on the spring, then returns
left on the exit tween. Everything lives in the tokens (\`fluidSpring\` for
JavaScript, the \`motion\` variables for CSS): duration values belong there, not
scattered through component code. A literal \`300ms\` is a fourth speed; an
effect that deliberately runs off the tiers names its timing once, next to the
code that owns it.

As CSS curves the springs settle in 100, 200 and 250ms. Color fades on hover and
press are \`motion.colorFade\` (80ms).`,
			example: { Component: Tokens, code: tokens },
		},
		{
			title: 'Reduced motion',
			text: `All springs respect the OS setting. Under \`prefers-reduced-motion\`
(\`media.reduced\`) Glaze's components drop travel and scale and keep the opacity
and color fades: a dialog fades instead of scaling, the fluid hover stops
sliding. Do the same in your own styles.`,
		},
		{
			title: 'Weight without reflow',
			text: `A label that turns semibold must not move the layout. Glaze's weights are
\`font-variation-settings\` pairs (\`font.normal\`, \`font.semibold\`, \`font.bold\`)
that move Inter's optical size with its weight, and the selected label keeps an
invisible semibold copy in the same grid cell to hold its width. Tabs, menus,
the segmented control and the sidebar do this already; this is the recipe for
your own.`,
			example: { Component: Weight, code: weight },
		},
		{
			title: 'Retune a tier',
			text: `\`motionTheme()\` (\`@celados/glaze/tokens\`) retunes a tier on the root or
any subtree. It computes every value of the tier from one entry: the spring the
JavaScript motion reads at animation start, its exit, and the CSS spring curve,
so they move together. A static \`createTheme(motion, …)\` must restate all of a
tier's keys from \`motionTokens()\`; changing only the spring data leaves the CSS
springs on the old curve, with no error.`,
			example: { Component: Retune, code: retune },
		},
	],
	design: `- Three tiers only: \`fast\` 0.08s bounce 0, \`moderate\` 0.16s bounce 0, \`slow\` 0.24s bounce 0.12. The bigger the thing that moves, the slower the spring; never hand-write a duration.
- Exits are plain tweens, ease-out, one tier quicker than the enter (fast 0.06s, moderate 0.12s, slow 0.16s), so a dismissal reads crisp and final rather than replaying the entrance in reverse.
- \`moderate\` is critically damped: the same perceived speed as a bouncier tier, but it lands exactly, so it carries what must settle precisely.
- Enter with springs, so an interrupted animation reverses from where it is.
- Animate \`transform\` and \`opacity\`, never \`top\`, \`left\`, \`width\` or \`height\`: that keeps motion on the compositor.
- Reduced motion means fewer and gentler, not none: drop transform and layout animation, keep opacity and color fades, which aid comprehension.
- Never stack two measured-height animations: a wrapper animating to a measured height springs only when it toggles itself, and snaps when a child's collapse changed the measurement.
- An icon swap keeps both glyphs mounted in one cell and crossfades them with a touch of blur and scale, the arriving glyph slower than the leaving one. Copy \`patterns/effects/action-swap\` before writing one.
- Each weight carries its own optical size (400 at opsz 14, 550 at 18, 700 at 25), so a label turning semibold holds its width within ±0.4px. Load Inter with its \`opsz\` axis (\`@fontsource-variable/inter/opsz.css\`); without it labels widen slightly as they get heavier.`,
	api: [
		{
			name: 'fluidSpring',
			description:
				"`@celados/glaze/springs`. The tiers as data for a JavaScript animator (`motion`'s `animate`): `fluidSpring.<tier>` is the enter, `fluidSpring.<tier>.exit` the exit tween.",
			props: [
				{
					name: 'fast',
					type: "{ type: 'spring', duration: 0.08, bounce: 0, exit: { duration: 0.06 } }",
					description: 'Hover, fades, tooltips, focus rings.',
				},
				{
					name: 'moderate',
					type: "{ type: 'spring', duration: 0.16, bounce: 0, exit: { duration: 0.12 } }",
					description: 'Critically damped: dropdowns, tabs, short travel.',
				},
				{
					name: 'slow',
					type: "{ type: 'spring', duration: 0.24, bounce: 0.12, exit: { duration: 0.16 } }",
					description: 'Dialogs, drawers, large surfaces.',
				},
			],
		},
		{
			name: 'springs helpers',
			description: '`@celados/glaze/springs`.',
			props: [
				{
					name: 'resolveSpring(element, tier)',
					type: 'FluidSpring',
					description:
						'The enter spring as themed at `element`: reads the `motion` variables, so a retuned region animates with its own tier.',
				},
				{
					name: 'resolveExit(element, tier)',
					type: 'FluidExit',
					description: 'The exit tween as themed at `element`.',
				},
				{
					name: 'exitFallbackMs(exit)',
					type: 'number',
					description:
						'The exit duration in ms plus 100ms, for a timer that releases a deferred unmount if a throttled tab stalls the animation.',
				},
				{
					name: 'prefersReducedMotion()',
					type: 'boolean',
					description: 'Whether the OS asks for reduced motion.',
				},
			],
		},
		{
			name: 'motion',
			description:
				'`@celados/glaze/tokens.stylex`. The tiers for CSS, per tier `fast`, `moderate`, `slow`.',
			props: [
				{
					name: '<tier>SpringDuration, <tier>SpringEasing',
					type: 'CSS time, linear()',
					description:
						"The tier's spring as a CSS transition: 100/200/250ms settle time and its curve.",
				},
				{
					name: '<tier>Duration',
					type: 'CSS time',
					description: '80/160/240ms, for a transition that cannot spring.',
				},
				{
					name: '<tier>Exit',
					type: 'number (s)',
					description:
						'The exit tween: `calc(<tier>Exit * 1s)` with an ease-out curve.',
				},
				{
					name: '<tier>',
					type: "'<duration> <bounce>'",
					description: 'The enter spring as data, read by `resolveSpring`.',
				},
				{
					name: 'colorFade',
					type: 'CSS time',
					default: '80ms',
					description: 'Hover and press color fades.',
				},
			],
		},
		{
			name: 'motionTheme',
			description:
				'`@celados/glaze/tokens`. Returns the `motion` group as an inline style for the root or a subtree.',
			props: [
				{
					name: 'tiers',
					type: 'Partial<Record<SpringTier, { duration: number; bounce: number; exit: { duration: number } }>>',
					description: "The tiers to retune; the others keep Glaze's defaults.",
				},
			],
		},
	],
}

export default page
