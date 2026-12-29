import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	ToggleController,
	ToggleDefault,
	ToggleDisabled,
	ToggleGroupDisabled,
	ToggleGroupMultiple,
	ToggleGroupSingle,
	ToggleGroupVertical,
	ToggleRtl,
	ToggleSecondary,
	ToggleToned,
} from './toggle-cases'
import { ToggleComposed } from './toggle-composed'

// UI SDK's documented Toggle and ToggleGroup states with Glaze's look
// (stories/fluid/toggle-cases.tsx).
const meta = { title: 'Fluid/Toggle' } satisfies Meta

export default meta

/** Label and glyph, pressed, label alone, glyph alone (`aria-label`). */
export const Default = reviewStory(() => <ToggleDefault />, {
	case: 'toggle-default',
})
/** Disabled, disabled while pressed, and `focusableWhenDisabled`. */
export const Disabled = reviewStory(() => <ToggleDisabled />, {
	case: 'toggle-disabled',
})
/** The pressed tint per accent, and high contrast. */
export const Toned = reviewStory(() => <ToggleToned />, {
	case: 'toggle-toned',
})
/** Secondary tile variant, standalone and in groups, neutral and branded. */
export const Secondary = reviewStory(() => <ToggleSecondary />, {
	case: 'toggle-secondary',
})
/** `pressed` / `onPressedChange` and a controller outside the toggle. */
export const Controller = reviewStory(() => <ToggleController />, {
	case: 'toggle-controller',
})
/** A group with one pressed at a time, `deselectable={false}`. */
export const GroupSingle = reviewStory(() => <ToggleGroupSingle />, {
	case: 'toggle-group-single',
})
/** A `multiple` group and a controller clearing it. */
export const GroupMultiple = reviewStory(() => <ToggleGroupMultiple />, {
	case: 'toggle-group-multiple',
})
/** `orientation="vertical"`. */
export const GroupVertical = reviewStory(() => <ToggleGroupVertical />, {
	case: 'toggle-group-vertical',
})
/** A disabled toggle in a group, and a disabled group. */
export const GroupDisabled = reviewStory(() => <ToggleGroupDisabled />, {
	case: 'toggle-group-disabled',
})
/** Right to left, mirrored glyphs. */
export const Rtl = reviewStory(() => <ToggleRtl />, { case: 'toggle-rtl' })
/**
 * Composed from the layers: a toggle and a group from `primitives/toggle` and
 * `stylex/toggle` only, beside the pre-bound ones.
 */
export const ComposedFromTheLayers = reviewStory(() => <ToggleComposed />, {
	case: 'toggle-composed',
	name: 'Composed from the layers',
})
