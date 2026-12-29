// Content of the FF Accordion docs page's Playground in its default state
// (upstream app/docs/accordion, lib/docs/playgrounds/accordion.tsx DEFAULT_STATE
// { expand: "oneOrNone", highlightExpanded: true } and ACCORDION_ITEMS in
// app/components/demo-data.ts, the first four), shared by the Glaze story
// (stories/fluid/accordion.stories.tsx) and the reference case
// (reference/docs/accordion.tsx). Framework-free.

/**
 * The preview is `flex w-full justify-center px-6 py-10` around a `w-72` group;
 * the stage shrink-wraps, so both sides fix the column (288 + 2 * 24).
 */
export const accordionDocsFrame = { width: 336 } as const

export const accordionDocsItems = [
	{
		value: 'item-1',
		title: 'What is Fluid Functionalism?',
		content:
			'A design philosophy where every animation serves a functional purpose — motion is information, not decoration.',
	},
	{
		value: 'item-2',
		title: 'How does fluid hover work?',
		content:
			'The closest item to your cursor is highlighted before you click, reducing targeting errors.',
	},
	{
		value: 'item-3',
		title: 'Why spring physics?',
		content:
			'Springs respond naturally to interruption — if a user reverses mid-transition, the animation adapts.',
	},
	{
		value: 'item-4',
		title: 'Is it compatible with shadcn/ui?',
		content:
			'Yes. Your existing theme, radius tokens, and setup apply automatically.',
	},
] as const

/**
 * `DEFAULT_STATE`: single + collapsible, the first item open, the tint on the
 * item.
 */
export const accordionDocsDefault = 'item-1'

/**
 * The Playground's two controls (lib/docs/playgrounds/accordion.tsx
 * `PlayState`) as story args. `expand`: one (always one open), oneOrNone
 * (single + collapsible), any (multiple).
 */
export type AccordionExpand = 'one' | 'oneOrNone' | 'any'
export const accordionExpandOptions: readonly AccordionExpand[] = [
	'one',
	'oneOrNone',
	'any',
]
export const accordionExpandLabels: Record<AccordionExpand, string> = {
	one: 'One at a time',
	oneOrNone: 'One or none',
	any: 'Any number',
}
/** `DEFAULT_STATE`: single + collapsible, the tint on the item. */
export const accordionPlaygroundDefaults = {
	expand: 'oneOrNone',
	highlightExpanded: true,
} satisfies { expand: AccordionExpand; highlightExpanded: boolean }

/**
 * The sections below render in `ComponentPreview` (`align="top"`, default
 * padding px-8 py-12, min-h-[120px]) around the 288px (w-72) group; the stage
 * shrink-wraps, so both sides fix the content box (288 + 2 * 32).
 */
export const accordionSectionFrame = { width: 352 } as const

/** "Standalone": one item with its own hover. */
export const accordionStandalone = {
	value: 'item-1',
	title: 'What is this component?',
	content:
		'A collapsible accordion with animated expand/collapse and spring-animated chevron.',
} as const

/** "Single Expand". */
export const accordionSingleItems = [
	{
		value: 'item-1',
		title: 'Getting Started',
		content:
			'Install the component and import it into your project. The accordion supports both single and multiple expand modes.',
	},
	{
		value: 'item-2',
		title: 'Styling',
		content:
			'The component integrates with the shape system for pill or rounded border-radius variants. All animations use spring physics.',
	},
	{
		value: 'item-3',
		title: 'Accessibility',
		content:
			'Built on Radix UI or Base UI Accordion (your pick) with WAI-ARIA attributes, keyboard navigation, and focus management.',
	},
	{
		value: 'item-4',
		title: 'Animation',
		content:
			'Smooth height transitions and spring-animated chevron rotation. The fluid hover background tracks your cursor.',
	},
] as const

/** "Multi Expand": `defaultValue={["item-1", "item-3"]}`. */
export const accordionMultiItems = [
	{
		value: 'item-1',
		title: 'First Section',
		content: 'Multiple items can be expanded at the same time.',
	},
	{
		value: 'item-2',
		title: 'Second Section',
		content: 'Click any trigger to expand or collapse independently.',
	},
	{
		value: 'item-3',
		title: 'Third Section',
		content: 'Each item operates independently in multiple mode.',
	},
] as const
export const accordionMultiDefault = ['item-1', 'item-3'] as const

/** "Row highlight": `highlight="trigger"`. */
export const accordionRowItems = [
	{
		value: 'item-1',
		title: 'Expanded, but not tinted',
		content: 'The panel reads as part of the page rather than a filled block.',
	},
	{
		value: 'item-2',
		title: 'Hover any row',
		content: 'The fill follows your cursor instead of marking a state.',
	},
	{
		value: 'item-3',
		title: 'Compare with the sections above',
		content: 'Those hold a block across the row and its panel while open.',
	},
] as const
