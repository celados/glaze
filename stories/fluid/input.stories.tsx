import type { Meta } from 'storybook-solidjs-vite'

import {
	InputDefault,
	InputDisabled,
	InputInvalid,
	InputSizes,
	InputStyles,
	InputTextarea,
	InputUnderline,
} from '../previews/input-preview'
import { previewStory } from '../previews/preview-story'

const meta = { title: 'Fluid/Input' } satisfies Meta

export default meta

/**
 * `input()` on a native text input: hairline at rest, hover fill, neutral focus
 * ring.
 */
export const Default = previewStory(() => <InputDefault />)

/** `size` and `shape` pins, as `button()`'s. */
export const SizesAndShapes = previewStory(() => <InputSizes />)

/** `aria-invalid="true"` takes the red ring. */
export const Invalid = previewStory(() => <InputInvalid />)

export const Disabled = previewStory(() => <InputDisabled />)

/** `multiline` for a `<textarea>`. */
export const Textarea = previewStory(() => <InputTextarea />)

/** `variant: 'underline'` on `<input>` and `<textarea>`. */
export const Underline = previewStory(() => <InputUnderline />)

/** Extra StyleX styles compose after the recipe. */
export const ExtraStyles = previewStory(() => <InputStyles />)
