import type { Meta } from 'storybook-solidjs-vite'

import { reviewStory } from './review-stage'
import {
	VideoPlayerBelowFold,
	VideoPlayerDefault,
	VideoPlayerErrorState,
	VideoPlayerLocalized,
	VideoPlayerMinimal,
	VideoPlayerWithController,
} from './video-player-cases'

// Hairline-to-filmstrip optical video player (`@celados/glaze/video-player`).
const meta = { title: 'Fluid/Video Player' } satisfies Meta

export default meta

/**
 * Full-featured optical player with chapters, client-side filmstrip extraction,
 * magnified preview loupe, return-to-spot bookmark and toggleable captions.
 */
export const Default = reviewStory(() => <VideoPlayerDefault />, {
	case: 'video-player-default',
})

/** Captions enabled by default, hovering cleanly over the optical HUD. */
export const CaptionsActive = reviewStory(
	() => <VideoPlayerDefault defaultCaptions />,
	{
		case: 'video-player-captions',
	},
)

/** Minimal 16:9 widescreen configuration without chapters or captions. */
export const Widescreen = reviewStory(() => <VideoPlayerMinimal />, {
	case: 'video-player-widescreen',
})

/** Media load error state with an alert overlay and Retry action. */
export const LoadError = reviewStory(() => <VideoPlayerErrorState />, {
	case: 'video-player-error',
})

/** Off-screen player stays idle with `preload="none"` and no `src` until scrolled near the viewport. */
export const LazyBelowFold = reviewStory(() => <VideoPlayerBelowFold />, {
	case: 'video-player-lazy',
})

/** External chapter buttons driving playback through `createVideoPlayerController()`. */
export const ExternalController = reviewStory(
	() => <VideoPlayerWithController />,
	{
		case: 'video-player-controller',
	},
)

/** Localized control, screen-reader and error strings via the `labels` prop. */
export const Localized = reviewStory(() => <VideoPlayerLocalized />, {
	case: 'video-player-localized',
})
