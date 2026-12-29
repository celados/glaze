// Dev builds only: start a diagnostics capture before the app mounts, so setup-time
// findings (strict reads, writes in owned scopes) land in it. The Playwright fixture in
// diagnostics.ts ends it after each test. The dynamic import keeps
// @solidjs/diagnostics out of production bundles, where DEV does not exist.
if (import.meta.env.DEV) {
	const { installDiagnosticsBridge } =
		await import('@solidjs/diagnostics/browser')
	const bridge = installDiagnosticsBridge({})
	// Correctness diagnostics gate the suite; cost checks (HOT_SCOPE_TIME, ...) are
	// timing-dependent budgets and flake on slower CI runners.
	bridge.begin({ attribution: { checks: false } })
	Object.assign(globalThis, { __ARK_E2E_DIAGNOSTICS__: bridge })
}
