// Ported from bklit-tanstack-charts (MIT) migrated/charts/live-line/live-css.ts at 9bdabac.
// The live line's JS-injected rules: the stylesheet pipeline rewrites typed `attr(... type(<number>))` into invalid syntax,
// and these are shaped by config (lerp curve, label pool), never by data.
import {
	COMMIT_MS,
	LABEL_POOL,
	headEasing,
	settleFrames,
	FRAME_MS,
	stairEasing,
} from '../../motion/chart/live-head-ease'
import { typedAttr } from '../css-hooks'

const SCOPE = '[data-gc-chart="liveline"]'
export const settleMs = (lerp: number): number =>
	Math.round(settleFrames(lerp) * FRAME_MS)

/** Clip widened by `--gc-live-ext` (tail + tip clearance); head slides from `--gc-live-dy` along the sampled curve; tail A slides in, B and the block under it grow from the dot on bklit's head easing
 * as a `linear()`. Parity classes restart each tick (nodes persist); rolls start from the path's start transform (Frame.roll); pooled labels show from step `--gc-s` to `--gc-e` of their group's stepped `--gc-st` (one animation per pool). */
export function liveCss(lerp: number): string {
	const headEase = stairEasing(headEasing(lerp), settleMs(lerp))
	const rules: string[] = [
		// Typed attr() is Chromium-only (133+); unguarded, `width:auto` overrides the rect's width and collapses the clip (the plot vanishes).
		// Under `@supports` other browsers clip at the native width.
		typedAttr(
			`${SCOPE} clipPath rect{width:calc(attr(width type(<number>),0) * 1px + var(--gc-live-ext,0px))}`,
		),
	]
	for (const parity of [0, 1]) {
		const still = '.gc-live-tail--still'
		// The roll's clock: linear in steady state, the intro easing on the first roll (the path's own tween easing either way).
		const roll = 'var(--gc-live-roll,600ms) var(--gc-live-roll-ease,linear)'
		const settle = `var(--gc-live-settle,1380ms) ${headEase}`
		// x: A rides the path's x start with its right end where bklit's clock puts N; B and the blocks under it grow from the dot.
		// y (rp/rd): the path's y start on the same clock (gap #33: the rolling path reprojects y over the whole roll).
		rules.push(
			`@keyframes gc-tail-a${parity}{from{transform:translate(var(--gc-live-ax,0px),0) scale(var(--gc-live-ak,1),1)}to{transform:translate(0,0) scale(1,1)}}`,
			`@keyframes gc-tail-x${parity}{from{scale:var(--gc-live-b0,0) 1}to{scale:1 1}}`,
			`@keyframes gc-tail-l${parity}{from{translate:var(--gc-live-ax,0px) 0}to{translate:0 0}}`,
			`${SCOPE} .gc-tp${parity} .gc-live-tail-l:not(${still}){animation:gc-tail-l${parity} ${roll}}`,
			`@keyframes gc-tail-y${parity}{from{transform:scaleY(1)}to{transform:scaleY(0)}}`,
			`@keyframes gc-tail-k${parity}{from{transform:scaleY(1)}to{transform:scaleY(var(--gc-live-k,1))}}`,
			`${SCOPE} .gc-tp${parity} .gc-live-tail-a:not(${still}){transform-box:view-box;transform-origin:var(--gc-live-xa,0px) 0;animation:gc-tail-a${parity} ${roll}}`,
			`${SCOPE} .gc-tp${parity} .gc-live-tail-x:not(${still}){animation:gc-tail-x${parity} ${roll}}`,
			`${SCOPE} .gc-tp${parity} .gc-live-tail-b:not(${still}){transform:scaleY(0);animation:gc-tail-x${parity} ${roll},gc-tail-y${parity} ${settle}}`,
			`${SCOPE} .gc-tp${parity} .gc-live-tail-k:not(${still}){transform:scaleY(var(--gc-live-k,1));animation:gc-tail-x${parity} ${roll},gc-tail-k${parity} ${settle}}`,
			`@keyframes gc-rp${parity}{from{transform:translate(0,var(--gc-live-ry-t,0px)) scale(1,var(--gc-live-ry-s,1))}to{transform:translate(0,0) scale(1,1)}}`,
			`${SCOPE} .gc-tp${parity} .gc-live-rp{transform-box:view-box;transform-origin:0 0;animation:gc-rp${parity} ${roll}}`,
			`${SCOPE} .gc-tp${parity} .gc-live-rp :is(path,polyline){vector-effect:non-scaling-stroke}`,
			`@keyframes gc-rd${parity}{from{transform:translate(0,var(--gc-live-ry-d,0px))}to{transform:translate(0,0)}}`,
			`@keyframes gc-dy${parity}{from{translate:0 var(--gc-live-dy,0px)}to{translate:0 0}}`,
			`${SCOPE} :is(.gc-live-tip,.gc-live-pulse-ov).gc-dp${parity}{animation:gc-dy${parity} var(--gc-live-settle,1380ms) ${headEase},gc-rd${parity} ${roll}}`,
			`@keyframes gc-st${parity}{from{--gc-st:0}to{--gc-st:${LABEL_POOL}}}`,
			`${SCOPE} .gc-sp${parity}{animation:gc-st${parity} ${LABEL_POOL * COMMIT_MS}ms steps(${LABEL_POOL},end)}`,
		)
	}
	for (let i = 0; i <= LABEL_POOL; i += 1) {
		rules.push(
			`${SCOPE} .gc-s${i}{--gc-s:${i}}`,
			`${SCOPE} .gc-e${i}{--gc-e:${i}}`,
		)
	}
	return rules.join('\n')
}
