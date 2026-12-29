import type { JSX } from '@solidjs/web'

/**
 * One component's hydration fixture
 * (tests/ssr/hydration/components/<name>.tsx): what it renders on the server
 * and hydrates in the browser, and which of its server nodes must still be on
 * the page after hydration (`claim`, a selector inside the fixture's own
 * section). The app (app.tsx) collects every file in components/ with
 * `import.meta.glob`, so a component adds its fixture and its spec
 * (components/<name>.spec.ts) and edits no shared file.
 */
export type HydrationFixture = {
	/** Server nodes the client must claim, inside this fixture's section. */
	claim: string
	Fixture: () => JSX.Element
}

/** The section a fixture renders in: `data-testid="hydration-<name>"`. */
export const sectionId = (name: string) => `hydration-${name}`
