import type { EnterTransition } from '../../motion/chart/phase'

import {
	DEFAULT_ENTER_MS,
	DEFAULT_ENTER_SPRING,
	toCssEase,
} from '../../motion/chart/enter-transition'
import { REST_NEVER, springCurve } from '../../motion/chart/spring-curve'
// Ported from bklit-tanstack-charts (MIT) migrated/charts/ring/entrance-css.ts at 9bdabac.
// Ring track entrance: bklit scales each track up from the centre (delay i * stagger); native arc enter only sweeps the angle, so the scale is CSS.
// Rules live in styles.css; this module emits the host vars they read (a ring with `animate: false` leaves `--gc-ra<i>` unset, so its animation is `none`).
import { MAX_INDEX } from '../polar/polar-dim'

const TRACK_STAGGER_MS = 80
const SPRING_MS = 1100
const SPRING_SAMPLES = 36

type VarEntry = readonly [string, string]

const timingVars = (
	transition: EnterTransition | undefined,
): readonly VarEntry[] => {
	if (transition?.type === 'spring') {
		return [
			['--gc-re-dur', `${SPRING_MS}ms`],
			[
				'--gc-re-ease',
				springCurve(
					{
						damping: transition.damping ?? DEFAULT_ENTER_SPRING.damping,
						mass: transition.mass ?? DEFAULT_ENTER_SPRING.mass,
						stiffness: transition.stiffness ?? DEFAULT_ENTER_SPRING.stiffness,
					},
					{
						decimals: 3,
						durationMs: SPRING_MS,
						rest: REST_NEVER,
						samples: SPRING_SAMPLES,
					},
				).ease,
			],
		]
	}
	return [
		[
			'--gc-re-dur',
			`${Math.round((transition?.duration ?? DEFAULT_ENTER_MS / 1000) * 1000)}ms`,
		],
		['--gc-re-ease', toCssEase(transition?.ease)],
	]
}

/** Host custom properties for the entrance: duration/ease/stagger from props, plus the animation name for each animating ring. */
const ringEntranceVars = (input: {
	readonly enterTransition: EnterTransition | undefined
	readonly enterStaggerScale: number
	readonly animate: readonly boolean[]
}): Record<string, string> =>
	Object.fromEntries<string>([
		...timingVars(input.enterTransition),
		['--gc-re-stagger', `${TRACK_STAGGER_MS * input.enterStaggerScale}ms`],
		...input.animate.flatMap((animate, index): VarEntry[] =>
			animate && index < MAX_INDEX ? [[`--gc-ra${index}`, 'gc-ring-in']] : [],
		),
	])

export { ringEntranceVars }
