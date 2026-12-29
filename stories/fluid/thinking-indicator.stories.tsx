import type { Meta } from 'storybook-solidjs-vite'

import type { ThinkingIndicatorDocsArgs } from '../../verification/fluid/docs-data/thinking-indicator'

import { reviewStory } from './review-stage'
import {
	ThinkingIndicatorBasicExample,
	ThinkingIndicatorPageLoadingExample,
	ThinkingIndicatorPlayground,
	thinkingIndicatorPlaygroundArgs,
	thinkingIndicatorPlaygroundArgTypes,
	ThinkingIndicatorSizesExample,
	ThinkingIndicatorStaticLabelExample,
} from './thinking-indicator-docs'

// FF's ThinkingIndicator docs page: "Basic" (reference case
// `docs-thinking-indicator-basic`) and a Playground over its two props
// (`docs-thinking-indicator`). Sizes, Page loading and Static label are Glaze
// examples of the primitive as general loading text; FF has no counterpart.
const meta = { title: 'Fluid/Thinking Indicator' } satisfies Meta

export default meta

export const Playground = reviewStory<ThinkingIndicatorDocsArgs>(
	(args) => <ThinkingIndicatorPlayground {...args} />,
	{
		case: 'docs-thinking-indicator',
		args: thinkingIndicatorPlaygroundArgs,
		argTypes: thinkingIndicatorPlaygroundArgTypes,
	},
)
export const Basic = reviewStory(() => <ThinkingIndicatorBasicExample />, {
	case: 'docs-thinking-indicator-basic',
})
export const Sizes = reviewStory(() => <ThinkingIndicatorSizesExample />, {
	case: 'docs-thinking-indicator-sizes',
})
export const PageLoading = reviewStory(
	() => <ThinkingIndicatorPageLoadingExample />,
	{ case: 'docs-thinking-indicator-page-loading' },
)
export const StaticLabel = reviewStory(
	() => <ThinkingIndicatorStaticLabelExample />,
	{ case: 'docs-thinking-indicator-static-label' },
)
