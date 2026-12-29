// Ported from bklit-tanstack-charts (MIT) migrated/charts/live-line/live-ylabels.tsx at 9bdabac.
import type { JSX } from '@solidjs/web'

import { motion } from '@tanstack/charts/motion'
import { createEffect, createMemo, createSignal } from 'solid-js'

import type { ChartMargin } from '../theme'
import type { Frame, RollClock, StepPick } from './live-frame'

import { COMMIT_MS } from '../../motion/chart/live-head-ease'
import { Chart } from '../../primitives/chart'
import { erase } from '../erased-types'
import { buildLiveYAxisDefinition } from './definition'
import { pickStep, rollYAt, shownDomain, stepRaw } from './live-frame'
import { yTickValues } from './live-yaxis'

const OVERLAY_STYLE: JSX.CSSProperties = {
	position: 'absolute',
	inset: '0',
	'pointer-events': 'none',
}

/** Gap between y labels and the plot, and the advance of one 12px mono glyph (bklit's font-mono text-xs). */
export const Y_LABEL_GAP = 8
const Y_LABEL_CHAR_PX = 7.2

interface LiveYLabelsProps {
	readonly frame: Frame
	readonly roll: { readonly current: { readonly roll: RollClock | null } }
	readonly pick: { readonly current: StepPick }
	readonly height: number
	readonly margin: ChartMargin
	readonly top: number
	readonly innerHeight: number
	readonly minGap: number
	readonly lerp: number
	readonly allowDecimals: boolean
	readonly position: 'left' | 'right'
	readonly format: (v: number) => string
	/** bklit's label box width (the margin minus its 8px gap). */
	readonly labelBox: number
	readonly labelShift: number
}

/** The y labels as their own chart over the line's, as bklit's LiveYAxis is its own layer (live-y-axis.tsx:188-191) re-reading the domain each 32ms commit (live-line-chart.tsx:275-284: step with hysteresis :120-129, labels :135-157, slots :160-176, spring :198-205).
 * In 1.0 a tick set lives in the scene, so a new step on the line's chart re-planned and snapped the path (charts-core motion.ts:985, motion-path.ts:94); here only this chart renders. Re-picks the on-screen domain (rollYAt) each display frame past COMMIT_MS until the first pick after settle. */
export function LiveYLabels(props: LiveYLabelsProps): JSX.Element {
	const [shown, setShown] = createSignal<{
		readonly frame: Frame
		readonly interval: number
		readonly domain: readonly [number, number]
	} | null>(null)
	// The intro, and the frame after it (a sample that lands mid-intro carries what is left of that roll, motion.ts:1918-1923), follow the
	// domain on screen; later frames keep their own.
	const prior = { frame: null as Frame | null, intro: false }
	const follow = createMemo(() => {
		const f = props.frame
		if (prior.frame !== f) {
			prior.intro = f.intro || (prior.frame?.intro ?? false)
			prior.frame = f
		}
		return prior.intro
	})
	// Before this frame's first pick: those labels start where the line does (the roll's start transform), the rest on the frame's domain.
	const start = createMemo(() => ({
		interval: props.frame.interval,
		domain: follow()
			? shownDomain(
					props.frame.yDomain,
					props.frame.roll,
					props.top,
					props.innerHeight,
				)
			: props.frame.yDomain,
	}))
	createEffect(
		() => ({
			frame: props.frame,
			roll: props.roll,
			pick: props.pick,
			top: props.top,
			innerHeight: props.innerHeight,
			minGap: props.minGap,
			lerp: props.lerp,
			start: start(),
			follow: follow(),
		}),
		({
			frame,
			roll,
			pick,
			top,
			innerHeight,
			minGap,
			lerp,
			start: initial,
			follow: shouldFollow,
		}) => {
			if (!frame.seed && !roll.current.roll) return undefined
			let last: { interval: number; domain: readonly [number, number] } =
				initial
			let raf = 0
			const tick = (time: number): void => {
				const r = roll.current.roll
				const p = pick.current
				// bklit's raw domain steps once per rAF tick (live-line-chart.tsx:105-127, :383-431), whether or not the tick commits.
				const raw = stepRaw(p, frame.yTarget, lerp)
				// bklit's commit clock is performance.now() read inside the tick, not the rAF timestamp (live-line-chart.tsx:399, :281), so a late tick
				// (a long mount frame) shifts every later commit with it.
				const now = performance.now()
				if (now - p.commit >= COMMIT_MS) {
					p.commit = now
					const onScreen = shownDomain(
						frame.yDomain,
						rollYAt(r, time),
						top,
						innerHeight,
					)
					const interval = pickStep(p, raw, innerHeight, minGap)
					const domain = shouldFollow ? onScreen : frame.yDomain
					// The seed frame only advances the latch (bklit's first tick already steps and picks, live-line-chart.tsx:383-431); its labels are the frame's own.
					if (frame.seed) return
					if (
						interval !== last.interval ||
						domain[0] !== last.domain[0] ||
						domain[1] !== last.domain[1]
					) {
						last = { interval, domain }
						setShown({ frame, interval, domain })
					}
					if (!r || (r.at !== null && time - r.at >= r.dur)) {
						return
					}
				}
				// Next re-pick frame (live-line-chart.tsx:383-431).
				raf = requestAnimationFrame(tick)
			}
			// Labels re-pick per lerp frame like bklit (live-line-chart.tsx:383-431, live-y-axis.tsx:191-205).
			raf = requestAnimationFrame(tick)
			return (): void => {
				cancelAnimationFrame(raf)
			}
		},
	)
	const now = createMemo(() => {
		const s = shown()
		return s?.frame === props.frame ? s : start()
	})
	// A label leaving the set stays, fading to 0, for the rest of the frame (bklit: AnimatePresence opacity spring, live-y-axis.tsx:191-205). The native
	// exit is cancelled by each render (charts-core motion.ts:985, `cancel: cleanup`), so a kept label's opacity is an update track the next render resumes.
	const kept = {
		frame: null as Frame | null,
		values: [] as readonly number[],
		leaving: [] as readonly number[],
	}
	const definition = createMemo(() => {
		const current = now()
		const ticks = yTickValues(
			current.domain,
			current.interval,
			props.innerHeight,
			props.allowDecimals,
		)
		const was =
			kept.frame === props.frame || (follow() && kept.frame)
				? [...kept.values, ...kept.leaving]
				: []
		const tickSet = new Set(ticks)
		const leaving = [...new Set(was.filter((v) => !tickSet.has(v)))]
		kept.frame = props.frame
		kept.values = ticks
		kept.leaving = leaving
		// bklit's label box is the margin minus an 8px gap, text right-aligned inside it; a label wider than that box overflows
		// towards the plot edge rather than past the container. Native anchors at the axis, so shrink the gap.
		const widest =
			Math.max(0, ...ticks.map((v) => props.format(v).length)) * Y_LABEL_CHAR_PX
		return buildLiveYAxisDefinition({
			xDomain: props.frame.xDomain,
			yDomain: current.domain,
			margin: props.margin,
			formatValue: props.format,
			yPosition: props.position,
			yTicks: [...ticks, ...leaving].sort((a, b) => a - b),
			yLeaving: leaving,
			yLabelPad:
				Y_LABEL_GAP + props.labelShift - Math.max(0, widest - props.labelBox),
			plotHeight: props.innerHeight,
		})
	})
	const renderer = motion({ initial: false })

	return (
		<div aria-hidden="true" data-gc-live-ylabels="" style={OVERLAY_STYLE}>
			<Chart
				definition={erase(definition())}
				renderer={renderer}
				height={props.height}
				ariaLabel=""
				tabIndex={-1}
			/>
		</div>
	)
}
