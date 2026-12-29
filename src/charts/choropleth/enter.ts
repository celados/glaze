// Ported from bklit-tanstack-charts (MIT) migrated/charts/choropleth/enter.ts at 9bdabac.
import type { ChartMotionTiming } from '@tanstack/charts'

import { createMemo, onSettled } from 'solid-js'

import type { EnterTransition } from '../../motion/chart/phase'

import {
	toEaseFn,
	toMotionTransition,
} from '../../motion/chart/enter-transition'
import { sampleEasingCss } from '../../motion/chart/spring-curve'
import { createReadyGate } from '../entrance/reveal-arm'

const ENTER_FADE_MS = 1100
const UPDATE_MORPH_MS = 180
const FADE_SAMPLES = 32

type EnterMotion = ReturnType<typeof toMotionTransition>

interface EnterReveal {
	readonly ready: () => boolean
	readonly enterMotion: () => EnterMotion
	/** Host custom properties of the layers' CSS fade (chart.css, `gc-choro-fade`). */
	readonly fadeVars: () => Readonly<Record<string, string>>
}

/** The fade as CSS values: bklit's curve over its first `animationDuration` ms (the isLoaded cut, choropleth-feature.tsx:381-385, snaps it to 1 when the animation ends), as a `linear()` easing. */
const computeFadeVars = (
	animationDuration: number,
	enterTransition: EnterTransition | undefined,
): Record<string, string> => {
	if (animationDuration <= 0) {
		return { '--gc-choro-fade-ms': '0ms' }
	}
	const curve = toEaseFn(enterTransition?.ease)
	const total =
		enterTransition?.duration === undefined
			? ENTER_FADE_MS
			: enterTransition.duration * 1000
	const span = total > 0 ? Math.min(1, animationDuration / total) : 1
	const { ease, end } = sampleEasingCss(curve, span, FADE_SAMPLES)
	return {
		'--gc-choro-fade-ease': ease,
		'--gc-choro-fade-end': String(end),
		'--gc-choro-fade-ms': `${animationDuration}ms`,
	}
}

/** Reveal lifecycle: the isLoaded gate (bklit's mount effect, choropleth-chart.tsx:390-397, arms it) and the CSS fade values. */
export const useEnterReveal = (
	host: () => HTMLElement | undefined,
	options: {
		readonly animationDuration: () => number
		readonly revealSignature: () => string
		readonly enterTransition: () => EnterTransition | undefined
	},
): EnterReveal => {
	// bklit's entering layer ignores the hover (no dim, no highlight) until `isLoaded`; the CSS gates the dim and the highlight on this.
	const gate = createReadyGate(host, options.animationDuration, {
		resetKey: options.revealSignature,
	})
	onSettled(() => {
		gate.arm()
	})

	// geoShape has no first-paint motion (UPSTREAM-GAPS #12), so the first paint's fade is CSS; a joining feature fades via this tween, other updates morph briefly.
	// Pan/zoom never reach the definition: the zoom layer writes the transform to the host and CSS moves the marks.
	const enterMotion = createMemo(() =>
		toMotionTransition(options.enterTransition(), {
			durationMs: ENTER_FADE_MS,
			keywordEases: true,
		}),
	)
	const fadeVars = createMemo(() =>
		computeFadeVars(options.animationDuration(), options.enterTransition()),
	)
	return { enterMotion, fadeVars, ready: gate.ready }
}

/** Per-layer `motion` option shared by the features and graticule geoShape layers. */
export const createLayerMotion =
	(enterMotion: EnterMotion) =>
	(context: { phase: string }): ChartMotionTiming =>
		context.phase === 'enter'
			? { transition: enterMotion }
			: {
					transition: {
						duration: UPDATE_MORPH_MS,
						easing: 'ease-out',
						type: 'tween',
					} as const,
				}
