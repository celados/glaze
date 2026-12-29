import type { Meta } from 'storybook-solidjs-vite'

import {
	MeterBasic,
	MeterChanging,
	MeterColors,
	MeterFormats,
	MeterNativeProps,
	MeterRtl,
	MeterValues,
} from './meter-cases'
import { MeterComposed } from './meter-composed'
import { reviewStory } from './review-stage'

// The Meter on UI SDK with Progress's capsule
// (docs/ui-sdk-migration/components/meter.md).
const meta = { title: 'Fluid/Meter' } satisfies Meta

export default meta

/** Storage used at 68%. */
export const Basic = reviewStory(() => <MeterBasic />, { case: 'meter-basic' })

/** Empty, partial, full and above the maximum. */
export const Values = reviewStory(() => <MeterValues />, {
	case: 'meter-values',
})

/** Bounds, a unit format and a value label. */
export const Formats = reviewStory(() => <MeterFormats />, {
	case: 'meter-formats',
})

/** Status and gray inks. */
export const Colors = reviewStory(() => <MeterColors />, {
	case: 'meter-colors',
})

/** A changing reading slides the fill. */
export const Changing = reviewStory(() => <MeterChanging />, {
	case: 'meter-changing',
})

/** Right to left. */
export const Rtl = reviewStory(() => <MeterRtl />, { case: 'meter-rtl' })

/** Native attributes and `aria-label`. */
export const NativeProps = reviewStory(() => <MeterNativeProps />, {
	case: 'meter-native-props',
})

/** From the public layers only, beside the pre-bound one. */
export const ComposedFromTheLayers = reviewStory(() => <MeterComposed />, {
	case: 'meter-composed',
	name: 'Composed from the layers',
})
