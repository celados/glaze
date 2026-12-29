import type { Meta } from 'storybook-solidjs-vite'

import {
	FileInputController,
	FileInputDefault,
	FileInputDisabled,
	FileInputForm,
	FileInputLimits,
	FileInputSingle,
	FileInputWithFiles,
} from './file-input-cases'
import { FileInputComposed } from './file-input-composed'
import { reviewStory } from './review-stage'

// UI SDK's documented File Input states with Glaze's look
// (stories/fluid/file-input-cases.tsx).
const meta = { title: 'Fluid/File Input' } satisfies Meta

export default meta

/** Several files. */
export const Default = reviewStory(() => <FileInputDefault />, {
	case: 'file-input-default',
})
/** Starting with files. */
export const WithFiles = reviewStory(() => <FileInputWithFiles />, {
	case: 'file-input-with-files',
})
/** `accept`, `maxSize`, `maxFiles` and rejections. */
export const Limits = reviewStory(() => <FileInputLimits />, {
	case: 'file-input-limits',
})
/** One file. */
export const Single = reviewStory(() => <FileInputSingle />, {
	case: 'file-input-single',
})
/** Disabled. */
export const Disabled = reviewStory(() => <FileInputDisabled />, {
	case: 'file-input-disabled',
})
/** In a Field and a form. */
export const Form = reviewStory(() => <FileInputForm />, {
	case: 'file-input-form',
})
/** `controller` from `createFileInputController()`. */
export const Controller = reviewStory(() => <FileInputController />, {
	case: 'file-input-controller',
})
/**
 * Composed from the layers: an attach row from `primitives/file-input` and
 * `stylex/file-input` only, beside the pre-bound file input.
 */
export const ComposedFromTheLayers = reviewStory(() => <FileInputComposed />, {
	case: 'file-input-composed',
	name: 'Composed from the layers',
})
