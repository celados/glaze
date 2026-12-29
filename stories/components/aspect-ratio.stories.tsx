import type { Meta } from 'storybook-solidjs-vite'

import {
	AspectRatioFits,
	AspectRatioPlayground,
	AspectRatioPreview,
	AspectRatioRatios,
	ratioLabel,
	ratios,
	type RatioName,
	type AspectRatioArgs,
} from '../previews/aspect-ratio-preview'
import { previewStory } from '../previews/preview-story'

// `aspectRatio()` is a style function (beUI AspectRatio), like `button()`: the
// frame is the application's own element.
const meta = { title: 'Components/Aspect Ratio' } satisfies Meta

export default meta

const labels = Object.fromEntries(
	(Object.keys(ratios) as RatioName[]).map((name) => [name, ratioLabel(name)]),
)

/**
 * Change the ratio; the frame morphs on the layout spring (reduced motion
 * snaps).
 */
export const Default = previewStory(() => <AspectRatioPreview />)

export const Playground = previewStory<AspectRatioArgs>(
	(_, args) => <AspectRatioPlayground {...args} />,
	{
		args: { ratio: '16-9', fit: 'cover' },
		argTypes: {
			ratio: {
				control: { type: 'select', labels: labels },
				options: Object.keys(ratios),
			},
			fit: { control: 'inline-radio', options: ['cover', 'contain'] },
		},
	},
)

/** 16 / 9, 1 / 1 and 4 / 3 frames at one width. */
export const Ratios = previewStory(() => <AspectRatioRatios />)

/** `fit: 'cover'` crops the image to the frame; `'contain'` shows all of it. */
export const Fit = previewStory(() => <AspectRatioFits />)
