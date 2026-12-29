// Ported from bklit-tanstack-charts (MIT) migrated/charts/live-line/live-tick-fade.ts at 9bdabac.
import { typedAttr } from '../css-hooks'
import { CLS, NOT_MOTION } from '../renderer-dom'

/** `--gc-fx` (focus x) and `--gc-pgx` / `--gc-pgy` (crosshair spring lag, UPSTREAM-GAPS #43) change every pointer move and spring frame, on the host. Inherited, each write restyled 122 elements (0.77 ms);
 * registered `inherits: false` (0.04 ms), they reach their readers (liveline.css) through an explicit `inherit` down the path of documented host/surface and part classes (gap #36) and live-xlabels.ts's class. */
const FOCUS_VARS_CSS =
	'@property --gc-fx{syntax:"<number>";inherits:false;initial-value:-9999}' +
	'@property --gc-pgx{syntax:"<number>";inherits:false;initial-value:0}' +
	'@property --gc-pgy{syntax:"<number>";inherits:false;initial-value:0}' +
	`[data-gc-chart="liveline"] :is(.ts-chart-host,.ts-chart-surface,svg.ts-chart,${CLS.guideLayer},${CLS.crosshair},${CLS.crosshairPlot},.gc-live-rule,${CLS.crosshairLabelX},${CLS.crosshairMarker},.gc-live-xlabels,text.gc-live-xlabel){--gc-fx:inherit;--gc-pgx:inherit;--gc-pgy:inherit}`
/** bklit LiveXAxis labelFadeOpacity: 0 within 50px of the crosshair, a linear ramp over the next 20px, 0.15s easeOut; one static rule on the slot's typed `x` vs `--gc-fx`, inline (the CSS pipeline rewrites `type(<number>)`).
 * Keyboard focus rides the roll via `--gc-kx` / `--gc-fxr` / `--gc-pl` / `--gc-kslide` (`data-gc-kedge`). The slide runs only while a key holds focus (--gc-fxd rewinds a start mid-roll); a pointer focus never reads it. Typed attr() is Chromium-only (133+): under `@supports`, else labels stay visible. */
export const TICK_FADE_CSS = [
	typedAttr(
		`[data-gc-chart="liveline"] text.gc-live-xlabel${NOT_MOTION}{opacity:clamp(0,calc((abs(attr(x type(<number>)) - var(--gc-fx,-9999)) - 50) / 20),1)!important;transition:opacity 150ms ease-out}`,
	),
	`@property --gc-fxr{syntax:"<number>";inherits:false;initial-value:0}`,
	`@keyframes gc-fxr0{from{--gc-fxr:var(--gc-live-shift,0)}to{--gc-fxr:0}}@keyframes gc-fxr1{from{--gc-fxr:var(--gc-live-shift,0)}to{--gc-fxr:0}}`,
	`[data-gc-chart="liveline"][data-gc-kfx][data-gc-roll="0"]{animation:gc-fxr0 var(--gc-live-roll,600ms) var(--gc-live-roll-ease,linear) var(--gc-fxd,0ms) both}`,
	`[data-gc-chart="liveline"][data-gc-kfx][data-gc-roll="1"]{animation:gc-fxr1 var(--gc-live-roll,600ms) var(--gc-live-roll-ease,linear) var(--gc-fxd,0ms) both}`,
	`[data-gc-chart="liveline"][data-gc-kfx]{--gc-fx:max(var(--gc-pl,-9999), calc(var(--gc-kx) + var(--gc-fxr)))}`,
	`[data-gc-chart="liveline"][data-gc-kfx][data-gc-jump]{--gc-fx:calc(max(var(--gc-pl,-9999), var(--gc-kx)) + var(--gc-fxr))}`,
	`[data-gc-chart="liveline"][data-gc-kfx][data-gc-jump][data-gc-kedge]{--gc-fx:max(var(--gc-pl,-9999), calc(var(--gc-kx) + var(--gc-fxr)))}`,
	FOCUS_VARS_CSS,
].join('')
