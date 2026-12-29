// Content of the FF Button docs page (upstream app/docs/button/page.tsx,
// lib/docs/playgrounds/button.tsx), shared by the Glaze stories
// (stories/fluid/button.stories.tsx, button-docs.tsx) and the reference cases
// (reference/docs/button.tsx). Framework-free.

export const buttonDocsLabel = 'Get started'

/** The Playground's LABELS. */
export const buttonDocsLabels = [
	'Get started',
	'Learn more',
	'Deploy',
	'Continue',
	'Ship it',
] as const

/**
 * The Playground in its default state; also the Storybook args (Controls) of
 * the Playground story. `size: 'auto'` follows the toolbar's size (FF: the Size
 * control follows the site-wide step until a value is picked).
 */
export const buttonDocsDefaults = {
	variant: 'primary',
	size: 'auto',
	label: buttonDocsLabel,
	iconOnly: false,
	leadingIcon: false,
	trailingIcon: false,
	loading: false,
	active: false,
	disabled: false,
} as const satisfies Record<string, string | boolean>
export type ButtonDocsArgs = {
	variant: 'primary' | 'secondary' | 'tertiary' | 'ghost' | 'destructive'
	size: 'auto' | 'default' | 'compact'
	label: string
	iconOnly: boolean
	leadingIcon: boolean
	trailingIcon: boolean
	loading: boolean
	active: boolean
	disabled: boolean
}

/** Section "Variants": the five variants. */
export const buttonDocsVariants = [
	{ variant: 'primary', label: 'Primary' },
	{ variant: 'secondary', label: 'Secondary' },
	{ variant: 'tertiary', label: 'Tertiary' },
	{ variant: 'ghost', label: 'Ghost' },
	{ variant: 'destructive', label: 'Destructive' },
] as const
