// The design oracle's vocabulary (docs/site.md#design-oracle): what is compared between
// Glaze's site and its reference, Fluid Functionalism's site, and what is allowed to differ.

/** The two sites. `ff` is the reference, `glaze` the port under test. */
export type SiteId = 'ff' | 'glaze'

/**
 * A Playwright selector per site, resolved inside the pair's `within` element (or the page
 * for `within: 'viewport'`); the first match is the element. `{path}` is replaced with the
 * scenario's path on that site. `null`: the site has no such element; when the other site
 * has one, that is a failure (`missing` on Glaze, `extra` when FF lacks it).
 */
type Selectors = Record<SiteId, string | null>

/** A UI step run before measuring a state: a click, a key chord, or a wait for a selector. */
export type Step = { click: string } | { press: string } | { waitFor: string }

export interface Pair {
	/** `<region>.<element>`; the first segment is the region the baseline is counted under. */
	id: string
	/** The pair whose box this one is measured from, or `viewport`. */
	within: string
	sel: Selectors
	/**
	 * Pixel diff of the two crops: `same-text` (default) runs it when both elements carry the
	 * same visible text, `always` runs it regardless (a shell whose content should match),
	 * `never` for large live containers that are covered by their own element pairs.
	 */
	pixels?: 'same-text' | 'always' | 'never'
	/**
	 * Which computed style is compared: `all` (default) or `box` (background, border, radius,
	 * padding, gap, shadow, opacity) for containers whose text is held by their own pairs.
	 */
	style?: 'all' | 'box'
	/** The visible text must match too (labels FF and Glaze share by design). */
	text?: boolean
}

export type Theme = 'light' | 'dark'

/**
 * The panel settings both sites load with, set the same on both so a run compares like with
 * like (the owner's call, docs/site.md#design-oracle): FF's Radius and Glaze's Shape share
 * these names, and both have the two sizes. FF keeps them in `ff_shape` / `ff_size`, Glaze in
 * its `glaze-site` cookie.
 */
export interface Settings {
	shape: 'sharp' | 'rounded' | 'pill'
	size: 'default' | 'compact'
}

export interface Scenario {
	/** A page (`switch`) or a state on a page (`switch:code`, `drawer`). */
	id: string
	path: Record<SiteId, string>
	/** Values for `{name}` placeholders in selectors (`{path}` is always the scenario's path). */
	vars?: Record<string, string>
	viewports: number[]
	/** Steps that put each site in the state before measuring. */
	steps?: Partial<Record<SiteId, Step[]>>
	/** Pair ids measured in this scenario, in report order. */
	pairs: string[]
}

/**
 * A difference that is decided, not a defect. Matches a failing check by pair id and check
 * name (a prefix: `style` covers every `style.*`), optionally narrowed to scenarios,
 * viewports or themes. A deviation that matches nothing in a full run is reported as stale.
 */
export interface Deviation {
	pair: string
	/** `geometry.<x|y|width|height>`, `style.<property>`, `pixels`, `text`, `visibility`, `missing`, `extra`; a prefix matches a group. */
	check: string
	scenarios?: string[]
	viewports?: number[]
	themes?: Theme[]
	/** Why the port differs here on purpose; a reviewer reads this, so name the decision. */
	reason: string
}
