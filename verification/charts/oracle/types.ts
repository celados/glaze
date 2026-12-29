/** A point in the chart host as fractions of its width and height. */
export type OraclePoint = readonly [number, number]

/** A traced step samples `probes` (names of the case's probes; all by default) every frame. */
type Traced = {
	trace?: string
	tail?: number
	probes?: string[]
	/** Why the reference is expected to stay still throughout this trace. */
	staticReason?: string
}

/** A selector shared across sides (string auto-renames `bkm` -> `gc`) or given per side. */
export type SideSelector = string | { ref: string; glaze: string }

export type OracleStep =
	| { settle: true }
	| {
			shot: string
			/** When true, preserves `:focus-visible` outlines for this shot. */ showFocus?: boolean
	  }
	| { hover: OraclePoint }
	| ({ path: { from: OraclePoint; to: OraclePoint; ms: number } } & Traced)
	| ({ leave: true } & Traced)
	| ({ click: string } & Traced)
	| ({ focus: true | SideSelector } & Traced)
	| ({ key: string } & Traced)
	| {
			/**
			 * Clicks `replay` to remount, captures the WAAPI animation on `target` (comparing
			 * duration, easing and keyframes), and takes deterministic screenshots at each
			 * normalized fraction in `at` (e.g. `[0.25, 0.5, 0.75]`).
			 */
			entrance: {
				replay: string
				target: SideSelector
				at: readonly number[]
				name: string
			}
	  }

export interface OracleCase {
	/** Reference route `/oracle/<id>` (from `reference/<id>.tsx`). */
	id: string
	/** Case-level reference URL, overriding the React showcase route. */
	referenceUrl?: string
	/** Storybook story id of the Glaze side. */
	story: string
	/** Name -> CSS selector of the parts traced per frame. Use ` >>> ` to enter an open shadow root. */
	probes: Record<string, SideSelector>
	/** Selector of the chart host whose contract is compared (default `[data-bkm-kit]`). */
	host?: SideSelector
	/** Legitimate attribute/CSS-var namespace prefix per side (defaults to `{ ref: 'bkm' | 'effect', glaze: 'gc' }`). */
	prefixes?: { ref: string; glaze: string }
	/** Explicit focus target element for `{ focus: true }` steps; asserted against `document.activeElement`. */
	focusTarget?: SideSelector
	/** Emulated `prefers-reduced-motion` media feature for this case (default `'no-preference'`). */
	reducedMotion?: 'reduce' | 'no-preference'
	/** Freeze native animation and JS frame clocks through SSR/hydration; only for cases without wall-timer startup phases. */
	startupClock?: 'frozen'
	steps: OracleStep[]
	/** Accepted divergences: shot or trace name -> reason. Empty by default. */
	accepted?: Record<string, string>
}
