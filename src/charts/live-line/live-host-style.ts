// Ported from bklit-tanstack-charts (MIT) migrated/charts/live-line/live-host-style.ts at 9bdabac.
import type { Frame } from './live-frame'

import { stepEase } from '../../motion/chart/live-head-ease'
import { settleMs } from './live-css'

interface LiveHostVarsArgs {
	readonly frame: Frame | null
	readonly pad: number
	readonly bklitWidth: number
	readonly plotRight: number
	readonly plotLeft: number
	readonly clipExt: number
	readonly lerpSpeed: number
	readonly introEaseCss: string
	readonly fillRamp: { readonly top: number; readonly bottom: number }
}

/** The roll, tail and dot parameters the host hands chart.css and live-css.ts as custom properties (rounded to what the eye can tell). */
export const liveHostVars = ({
	frame,
	pad,
	bklitWidth,
	plotRight,
	plotLeft,
	clipExt,
	lerpSpeed,
	introEaseCss,
	fillRamp,
}: LiveHostVarsArgs): Record<string, string> => ({
	'--gc-live-roll': `${frame?.rollMs ?? 600}ms`,
	'--gc-live-pad': `${pad}px`,
	'--gc-live-ax': `${Math.round((frame?.roll.x ?? 0) * 100) / 100}px`,
	'--gc-live-ak': String(Math.round((frame?.roll.ak ?? 1) * 1e4) / 1e4),
	'--gc-live-xa': `${Math.round((frame?.roll.xa ?? 0) * 100) / 100}px`,
	'--gc-live-b0': String(Math.round((frame?.roll.b0 ?? 0) * 1e4) / 1e4),
	'--gc-live-ry-s': String(Math.round((frame?.roll.s ?? 1) * 1e5) / 1e5),
	'--gc-live-ry-t': `${Math.round((frame?.roll.t ?? 0) * 100) / 100}px`,
	'--gc-live-ry-d': `${Math.round((frame?.roll.d ?? 0) * 100) / 100}px`,
	'--gc-live-roll-ease':
		frame?.intro === true ? introEaseCss : stepEase(frame?.rollMs ?? 600),
	'--gc-live-ext': `${Math.round(clipExt * 100) / 100}px`,
	'--gc-live-settle': `${settleMs(lerpSpeed)}ms`,
	'--gc-live-k': String(
		frame && !frame.intro && !frame.seed
			? Math.round(frame.k * 1000) / 1000
			: 1,
	),
	'--gc-live-dy':
		frame && !frame.intro && !frame.seed
			? `${Math.round(frame.dy * 100) / 100}px`
			: '0px',
	'--gc-live-fade-x0': `${plotLeft}px`,
	'--gc-live-fade': `${Math.round(bklitWidth * 0.04 * 10) / 10}px`,
	'--gc-live-fill-top': `${fillRamp.top}px`,
	'--gc-live-fill-bottom': `${fillRamp.bottom}px`,
	'--gc-live-cut': `${Math.floor(frame?.roll.xa ?? plotRight)}px`,
	'--gc-live-shift': String(Math.round((frame?.roll.x ?? 0) * 100) / 100),
})
