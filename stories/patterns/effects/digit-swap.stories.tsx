import type { Meta } from 'storybook-solidjs-vite'

import { previewStory } from '../../previews/preview-story'
import {
	DigitSwapPreview,
	InlineNumbersPreview,
} from '../../previews/text-previews'

const meta = { title: 'Patterns/Effects/Digit Swap' } satisfies Meta

export default meta

/** Masked card digits roll through fixed character slots in either direction. */
export const Default = previewStory(() => <DigitSwapPreview />)

/**
 * Digits share the baseline of the surrounding text and `$` keeps its natural
 * width.
 */
export const InlineBaseline = previewStory(() => <InlineNumbersPreview />)
