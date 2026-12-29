import type { Meta } from 'storybook-solidjs-vite'

import {
	ColorPickerCompact,
	ColorPickerController,
	ColorPickerDefault,
	ColorPickerDisabled,
	ColorPickerForm,
	ColorPickerFormatOpen,
	ColorPickerFormats,
	ColorPickerPopoverDisabled,
	ColorPickerPopoverField,
	ColorPickerPopoverSheet,
	ColorPickerRemovable,
	ColorPickerSpaces,
	ColorPickerSwatches,
	ColorPickerSwatchRow,
} from './color-picker-cases'
import { ColorPickerComposed } from './color-picker-composed'
import { reviewStory } from './review-stage'

// UI SDK's documented Color Picker states and Fluid Functionalism's, with
// Glaze's look (stories/fluid/color-picker-cases.tsx).
const meta = { title: 'Fluid/Color Picker' } satisfies Meta

export default meta

/** FF's panel: HEX, the alpha rail and the alpha percent. */
export const Default = reviewStory(() => <ColorPickerDefault />, {
	case: 'color-picker-default',
})
/** The format menu, controlled; and a panel starting in OKLCH. */
export const Formats = reviewStory(() => <ColorPickerFormats />, {
	case: 'color-picker-formats',
})
/** `alpha={false}`, and one format (no menu). */
export const Compact = reviewStory(() => <ColorPickerCompact />, {
	case: 'color-picker-compact',
})
/** FF's swatch strip. */
export const Swatches = reviewStory(() => <ColorPickerSwatches />, {
	case: 'color-picker-swatches',
})
/** HSL and OKLCH. */
export const Spaces = reviewStory(() => <ColorPickerSpaces />, {
	case: 'color-picker-spaces',
})
/** Disabled and read-only. */
export const Disabled = reviewStory(() => <ColorPickerDisabled />, {
	case: 'color-picker-disabled',
})
/** In a Field and a form. */
export const Form = reviewStory(() => <ColorPickerForm />, {
	case: 'color-picker-form',
})
/** `controller` from `createColorPickerController()`. */
export const Controller = reviewStory(() => <ColorPickerController />, {
	case: 'color-picker-controller',
})
/** `ColorPickerPopover` with FF's field trigger. */
export const Popover = reviewStory(() => <ColorPickerPopoverField />, {
	case: 'color-picker-popover',
})
/** FF's removable trigger: `onRemove` adds an X inside the field trigger. */
export const Removable = reviewStory(() => <ColorPickerRemovable />, {
	case: 'color-picker-removable',
})
/** The format menu open from the start (`defaultFormatOpen`). */
export const FormatOpen = reviewStory(() => <ColorPickerFormatOpen />, {
	case: 'color-picker-format-open',
})
/**
 * Presets (`colorSwatch()`) and a custom swatch (`ColorPickerPopover
 * trigger="swatch"`) that opens the full picker.
 */
export const SwatchRow = reviewStory(() => <ColorPickerSwatchRow />, {
	case: 'color-picker-swatch-row',
})
/** The popover presented as a sheet (what `auto` does on small touch screens). */
export const PopoverSheet = reviewStory(() => <ColorPickerPopoverSheet />, {
	case: 'color-picker-popover-sheet',
})
/** Disabled popover triggers. */
export const PopoverDisabled = reviewStory(
	() => <ColorPickerPopoverDisabled />,
	{ case: 'color-picker-popover-disabled' },
)
/**
 * Composed from the layers: a popover opened from a swatch, built from
 * `primitives/color-picker`, `stylex/color-picker` and the Popover, beside the
 * pre-bound one.
 */
export const ComposedFromTheLayers = reviewStory(
	() => <ColorPickerComposed />,
	{
		case: 'color-picker-composed',
		name: 'Composed from the layers',
	},
)
