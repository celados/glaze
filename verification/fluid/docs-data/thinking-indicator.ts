// Content of the FF ThinkingIndicator docs page (upstream
// app/docs/thinking-indicator/page.tsx): the "Basic" section is the component
// with its defaults; the page has no playground, so the Playground exposes the
// component's two props. Shared by the Glaze stories
// (stories/fluid/thinking-indicator.stories.tsx) and the reference cases
// (reference/docs/thinking-indicator.tsx). Framework-free.

/**
 * The Playground in its default state; also the Storybook args (Controls) of
 * its story. `size: 'auto'` follows the toolbar's size, as FF's component does
 * without a `size` prop.
 */
export const thinkingIndicatorDocsDefaults = {
	showIcon: true,
	size: 'auto',
} as const satisfies Record<string, string | boolean>

export type ThinkingIndicatorDocsArgs = {
	showIcon: boolean
	size: 'auto' | 'default' | 'compact'
}
