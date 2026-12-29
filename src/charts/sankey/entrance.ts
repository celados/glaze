// Ported from bklit-tanstack-charts (MIT) migrated/charts/sankey/entrance.ts at 9bdabac.
import type { ChartMotionTransition } from '@tanstack/charts'

import type { EntranceOrigin } from '../../motion/chart/entrance-origin'
import type { Transition } from '../../motion/chart/phase'

import { toMotionTransition } from '../../motion/chart/enter-transition'

/** bklit: the node and label opacities are WAAPI (motion.rect / motion.g), the node scaleY and label slide are JS-driven (motion clock) (see alignEntranceStart). */
export const SANKEY_ENTRANCE_ORIGINS = {
	'gc-sankey-label-in': 'frame',
	'gc-sankey-node-grow': 'motion',
	'gc-sankey-label-in-left': 'motion',
	'gc-sankey-label-in-right': 'motion',
} as const satisfies Readonly<Record<string, EntranceOrigin>>

// bklit enter transition prop -> native motion transition (default: 1100ms cubic-bezier tween; springs use motion's rest thresholds).
const MOTION_REST = { restDelta: 0.5, restSpeed: 2 } as const
export const toNativeTransition = (
	transition: Transition | undefined,
	durationMs: number,
): ChartMotionTransition => {
	const native = toMotionTransition({
		duration: durationMs / 1000,
		...transition,
	})
	return native.type === 'spring' ? { ...native, ...MOTION_REST } : native
}
