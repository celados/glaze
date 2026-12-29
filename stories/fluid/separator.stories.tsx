import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	SeparatorDecorative,
	SeparatorLabelled,
	SeparatorNativeProps,
	SeparatorProfile,
	SeparatorRows,
	SeparatorStacked,
	SeparatorStrong,
	SeparatorVertical,
} from './separator-cases'
import { SeparatorComposed } from './separator-composed'

// The Separator on UI SDK with FF's hairline
// (docs/ui-sdk-migration/components/separator.md).
const meta = { title: 'Fluid/Separator' } satisfies Meta

export default meta

/** Between a profile's header and its bio. */
export const Horizontal = reviewStory(() => <SeparatorProfile />, {
	case: 'separator-horizontal',
})

/** Between links in a row. */
export const Vertical = reviewStory(() => <SeparatorVertical />, {
	case: 'separator-vertical',
})

/** A vertical line spans a number and its label. */
export const StackedContent = reviewStory(() => <SeparatorStacked />, {
	case: 'separator-stacked',
})

/** Between rows of details, inset from the card's edges. */
export const Rows = reviewStory(() => <SeparatorRows />, {
	case: 'separator-rows',
})

/** Decorative lines around "or". */
export const Decorative = reviewStory(() => <SeparatorDecorative />, {
	case: 'separator-decorative',
})

/** The hairline and the strong line. */
export const Strong = reviewStory(() => <SeparatorStrong />, {
	case: 'separator-strong',
})

/** Native attributes, class, style, styles and render. */
export const Labelled = reviewStory(() => <SeparatorLabelled />, {
	case: 'separator-labelled',
})
export const NativeProps = reviewStory(() => <SeparatorNativeProps />, {
	case: 'separator-native-props',
})

/** The hairline from the public layers only, beside the pre-bound one. */
export const ComposedFromTheLayers = reviewStory(() => <SeparatorComposed />, {
	case: 'separator-composed',
	name: 'Composed from the layers',
})
