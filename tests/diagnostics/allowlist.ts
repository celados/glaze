/**
 * Diagnostics the sweep accepts. An entry is the cost of measuring: a pattern
 * the Solid diagnostic reads as a defect but that is the design, with the
 * reason. A Glaze bug never goes here: fix it
 * (docs/contributing.md#solid-diagnostics-sweep). `at` is a source-location
 * prefix, `owner` a substring of the owner chain.
 */
export type Allowed = {
	code: string
	at?: string
	owner?: string
	reason: string
}

export const ALLOWLIST: Allowed[] = [
	{
		code: 'EFFECT_WRITES_OWN_SOURCE',
		owner: 'Sdk.Command',
		reason:
			"A controlled Command's options effect highlights the first match and calls onValueChange inside the effect; the app's write feeds the same memo (upstream vercel-labs/ui#582: closed, still seen in fluid-command--controlled on 0.1.0-beta.26). One extra flush; UI SDK's, no Glaze workaround.",
	},
	{
		code: 'EFFECT_RELAY_TEAR',
		owner: 'Sdk.Command',
		reason: 'Same relay as the entry above (upstream vercel-labs/ui#582).',
	},
	{
		code: 'HUGE_FAN_IN',
		at: 'node_modules/@ui-sdk/solid/dist/solid/use-primitive.jsx',
		reason:
			"UI SDK's renderElement spreads resolved props onto dynamic(() => tag), so a 1000+ row stress story (fluid-waterfall--large) tracks every row's child sources in UI SDK's spread effect. Upstream UI SDK's, no Glaze workaround.",
	},
	{
		code: 'STRICT_READ_UNTRACKED',
		owner: 'Sdk.MenuItem',
		reason:
			"UI SDK's MenuItem reads a spread's merged props in the component body (upstream vercel-labs/ui#1388, docs/ui-sdk-migration/backlog.md); Glaze's styled MenuItem spreads its forwarded attributes onto it, as every styled component must. Behavior is right; the warning is UI SDK's, and Glaze holds no workaround.",
	},
	{
		code: 'STRICT_READ_UNTRACKED',
		at: 'stories/fluid/',
		owner: '<MenuItem>',
		reason:
			'The same UI SDK MenuItem read (vercel-labs/ui#1388) where a story spreads props onto the primitive MenuItem directly (breadcrumb menus, composed menu and menubar).',
	},
]

/**
 * A finding as either channel reports it: the console sweep (`at`, `owner` from
 * the printed lines) or the hydration fixture's bridge (`loc`, `ownerPath`,
 * mapped by `fromBridge`).
 */
export type Reported = { code: string; at?: string; owner?: string }

/** Whether ALLOWLIST accepts the finding. The one rule every gate applies. */
export function isAllowed(finding: Reported) {
	return ALLOWLIST.some(
		(entry) =>
			entry.code === finding.code &&
			(!entry.at || (finding.at ?? '').startsWith(entry.at)) &&
			(!entry.owner || (finding.owner ?? '').includes(entry.owner)),
	)
}

/** A diagnostics-bridge event (`@solidjs/diagnostics/browser`) as a `Reported`. */
export function fromBridge(event: {
	code: string
	loc?: string
	ownerPath?: string[]
}): Reported {
	return {
		code: event.code,
		at: event.loc?.replace(/^(?:\.\.\/)+/, ''),
		owner: event.ownerPath?.join(' › '),
	}
}

/**
 * Resources that belong to the page, not to the story that loaded their module:
 * they end by themselves, and on a slow machine the story may be gone first. An
 * entry is the start of the leftover the harness reports.
 */
const PAGE_RESOURCES: { leftover: string; reason: string }[] = [
	{
		leftover: 'requestAnimationFrame at src/charts/live-line/live-display.ts:',
		reason:
			"The module measures the display's refresh rate once when it loads: eight frames, no loop.",
	},
]

/** Whether the harness's leftover-after-unmount issue is a page's own resource. */
export const isPageResource = (issue: string): boolean =>
	issue.endsWith(': active after unmount') &&
	PAGE_RESOURCES.some(({ leftover }) => issue.startsWith(leftover))
