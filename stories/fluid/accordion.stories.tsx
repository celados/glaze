import type { Meta } from 'storybook-solidjs-vite'

import {
	accordionExpandLabels,
	accordionExpandOptions,
	accordionPlaygroundDefaults,
	type AccordionExpand,
} from '../../verification/fluid/docs-data/accordion'
import {
	AccordionController,
	AccordionDisabled,
	AccordionFindInPage,
	AccordionKeepMounted,
	AccordionMotion,
	AccordionNativeProps,
	AccordionNested,
	AccordionRtl,
} from './accordion-cases'
import { AccordionComposed } from './accordion-composed'
import {
	AccordionControlledExample,
	AccordionMultiExpandExample,
	AccordionPlaygroundExample,
	AccordionRowHighlightExample,
	AccordionSingleExpandExample,
	AccordionStandaloneExample,
} from './accordion-docs'
import { fluidStory } from './fluid-story'
import { reviewStory } from './review-stage'

// Accordion on UI SDK (docs/ui-sdk-migration/components/accordion.md): one story
// per section of FF's Accordion docs page, in the page's order (reference cases
// `docs-accordion[-<section>]`), then UI SDK's documented Accordion states with
// Glaze's look (stories/fluid/accordion-cases.tsx). The `Fixture*` states are
// the `fluid-accordion` scenarios of the fluid fixture
// (stories/previews/fluid-fixture*.tsx).
const meta = { title: 'Fluid/Accordion' } satisfies Meta

export default meta

/**
 * The page's Playground: Expand (one at a time / one or none / any number) and
 * Highlight expanded are its two controls; the Fixture states mirror them.
 */
export const Playground = reviewStory<{
	expand: AccordionExpand
	highlightExpanded: boolean
}>(
	(args) => (
		<AccordionPlaygroundExample
			expand={args.expand}
			highlightExpanded={args.highlightExpanded}
		/>
	),
	{
		case: 'docs-accordion',
		args: accordionPlaygroundDefaults,
		argTypes: {
			expand: {
				control: 'select',
				options: accordionExpandOptions,
				labels: accordionExpandLabels,
				description: 'How many items can be open at once',
			},
			highlightExpanded: {
				control: 'boolean',
				description: 'An expanded item holds its tint (highlight="item")',
			},
		},
	},
)
export const Standalone = reviewStory(() => <AccordionStandaloneExample />, {
	case: 'docs-accordion-standalone',
})
export const SingleExpand = reviewStory(
	() => <AccordionSingleExpandExample />,
	{ case: 'docs-accordion-single-expand' },
)
export const MultiExpand = reviewStory(() => <AccordionMultiExpandExample />, {
	case: 'docs-accordion-multi-expand',
})
export const RowHighlight = reviewStory(
	() => <AccordionRowHighlightExample />,
	{ case: 'docs-accordion-row-highlight' },
)

export const Controlled = reviewStory(() => <AccordionControlledExample />, {
	case: 'accordion-controlled',
})

export const Fixture = fluidStory('fluid-accordion', 'default')
export const FixtureTrigger = fluidStory('fluid-accordion', 'trigger')
export const FixtureMultiple = fluidStory('fluid-accordion', 'multiple')
export const FixtureFixed = fluidStory('fluid-accordion', 'fixed')

/** `disabled` on an item, a trigger and the whole accordion. */
export const Disabled = reviewStory(() => <AccordionDisabled />, {
	case: 'accordion-disabled',
})
/** `controller` (expand and collapse all), a controlled value, a refusal. */
export const Controller = reviewStory(() => <AccordionController />, {
	case: 'accordion-controller',
})
/** `keepMounted` keeps a panel's draft. */
export const KeepMounted = reviewStory(() => <AccordionKeepMounted />, {
	case: 'accordion-keep-mounted',
	name: 'Keep mounted',
})
/** `hiddenUntilFound`: find in page and links reach closed panels. */
export const FindInPage = reviewStory(() => <AccordionFindInPage />, {
	case: 'accordion-find-in-page',
	name: 'Find in page',
})
/** An accordion in a panel, with lower headings. */
export const Nested = reviewStory(() => <AccordionNested />, {
	case: 'accordion-nested',
})
/** A tall panel: the height and fade, opening and closing. */
export const Motion = reviewStory(() => <AccordionMotion />, {
	case: 'accordion-motion',
})
/** Right to left. */
export const Rtl = reviewStory(() => <AccordionRtl />, {
	case: 'accordion-rtl',
})
/** Native attributes, handlers, `render`, `icon` and `size` on the parts. */
export const NativeProps = reviewStory(() => <AccordionNativeProps />, {
	case: 'accordion-native-props',
})
/**
 * Composed from the layers: an accordion from `primitives/accordion` and
 * `stylex/accordion` only, beside the pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(() => <AccordionComposed />, {
	case: 'accordion-composed',
	name: 'Composed from the layers',
})
