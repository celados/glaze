import type { DocPageData } from '../types'

import Basic from './examples/basic'
import basic from './examples/basic.tsx?code'
import Minimal from './examples/minimal'
import minimal from './examples/minimal.tsx?code'

const page: DocPageData = {
	intro:
		'An optical `<video>` player derived from [Hairline UI](https://hairlineui.com/ui/video-player) (MIT). At rest, a 3px hairline rail segmented by chapter micro-gaps; hovering or scrubbing springs it open into a 38px live filmstrip of extracted frames with a magnified preview loupe. Zero third-party player runtime, and viewport-lazy by default during SSR.',
	sections: [
		{
			title: 'Chapters, filmstrip and bookmark',
			text: 'Hover the 3px hairline to spring open the 38px filmstrip and loupe. Jumping more than 2.5 seconds leaves an amber return-to-spot pill (`B` jumps back). Toggle captions with the CC button or `C`, cycle speed with `<`/`>`, and navigate with `Space`/`K`, `J`/`L`, arrows, `0–9`, `M` and `F`.',
			example: { Component: Basic, code: basic },
		},
		{
			title: 'Minimal widescreen',
			text: 'Without `chapters` or `captions`, the HUD strips down to playback, hover-expanding volume, tabular clock, speed, PiP and fullscreen. Set `aspectRatio="16 / 9"` to lock the frame before metadata arrives.',
			example: { Component: Minimal, code: minimal },
		},
	],
	design: `- **Three-tier SSR & viewport-lazy activation**: with \`loading="lazy"\` (default unless \`autoPlay\` is true), SSR and initial hydration emit the static frame and a native \`<img loading="lazy">\` poster with \`preload="none"\` and no \`src\` on \`<video>\`, keeping off-screen players at zero bytes before scroll while preserving instant SSR LCP above the fold. Entering within 200px of the viewport (or direct user interaction / \`controller.play()\` / \`controller.seekTo()\`) attaches \`src\` and dynamically imports \`@celados/glaze/motion/video-player\`; client-side filmstrip extraction stays deferred until first HUD or scrubber interaction so normal playback never double-downloads the media.
- **Imperative controller & localization**: \`createVideoPlayerController()\` exposes \`play()\`, \`pause()\`, \`togglePlay()\`, \`seekTo(time, { bookmark, play })\` and \`returnToBookmark()\` for external chapter indexes without DOM queries; \`labels\` overrides every control, screen-reader, live-status and error string while keeping \`label\` as a shorthand for the root region name.
- **Hairline-to-filmstrip spring**: a damped spring drives the rail height (3px → 38px), corner radius, filmstrip opacity and preview loupe together. Real frames are extracted client-side into a bounded 16-entry LRU cache (or loaded from \`thumbnails\` for non-CORS CDNs), falling back cleanly to a Bayer rail.
- **8×8 Bayer buffering veil**: while waiting for frames, a fine optical scan breathes over the stage and sleeps at 0% CPU once frames arrive, when off-screen or under reduced motion.
- **Keyboard & focus**: native \`Space\`/\`Enter\` stay intact on buttons, the seek rail follows the APG Slider arrow/PageUp/PageDown/Home/End contract, and keyboard focus inside the HUD keeps controls visible.`,
	api: [
		{
			name: 'VideoPlayer',
			description:
				'The root `<div role="region">`; native attributes and handlers land on it. Content is driven by its media props.',
			props: [
				{
					name: 'src',
					type: 'string',
					description: 'Video URL (MP4 / WebM).',
				},
				{
					name: 'poster',
					type: 'string',
					description:
						'Poster image URL rendered as `<img loading="lazy">` (or `eager` when `loading="eager"` / `autoPlay`) until playback or seek starts.',
				},
				{
					name: 'loading',
					type: "'lazy' | 'eager'",
					default: "'lazy'",
					description:
						'Defers poster image loading, media `src`, VTT fetch and dynamic motion engine import until near the viewport or interaction (`autoPlay` implies `eager`).',
				},
				{
					name: 'chapters',
					type: 'readonly VideoChapter[]',
					description:
						'Chapter markers (`{ time, title }`) rendered as hairline gaps and named in the scrub loupe and control bar.',
				},
				{
					name: 'captions',
					type: 'readonly VideoCaption[]',
					description:
						'Inline timed captions (`{ start, end, text }`) rendered above the optical HUD.',
				},
				{
					name: 'captionSrc',
					type: 'string',
					description:
						'WebVTT (`.vtt`) captions URL, parsed client-side when active plus a native `<track>`.',
				},
				{
					name: 'thumbnails',
					type: 'readonly string[]',
					description:
						'Pre-generated thumbnail URLs across the timeline (ideal for non-CORS video CDNs).',
				},
				{
					name: 'filmstripFrames',
					type: 'number',
					default: '10',
					description:
						'Number of frames extracted into the client-side filmstrip cache (clamped 6–16).',
				},
				{
					name: 'aspectRatio',
					type: 'string',
					default: "'16 / 10'",
					description:
						'CSS `aspect-ratio` holding the stage geometry before metadata arrives.',
				},
				{
					name: 'muted / autoPlay / loop',
					type: 'boolean',
					default: 'false',
					description:
						'Standard playback flags (`autoPlay` forces muted start and `loading="eager"`).',
				},
				{
					name: 'defaultCaptions',
					type: 'boolean',
					default: 'false',
					description: 'Initial captions visibility when captions exist.',
				},
				{
					name: 'sound',
					type: 'boolean',
					default: 'false',
					description:
						'Opt-in quiet Web Audio ticks on seek, bookmark return and speed cycle.',
				},
				{
					name: 'label',
					type: 'string',
					default: "'Video player'",
					description:
						'Accessible name for the player `region` (overrides `labels.region`).',
				},
				{
					name: 'labels',
					type: 'Partial<VideoPlayerLabels>',
					default: 'DEFAULT_VIDEO_PLAYER_LABELS',
					description:
						'Localized overrides for every control, screen-reader, live-status and error string.',
				},
				{
					name: 'controller',
					type: 'VideoPlayerController',
					description:
						'Imperative handle from `createVideoPlayerController()` for external chapter indexes (`play`, `pause`, `togglePlay`, `seekTo`, `returnToBookmark`).',
				},
				{
					name: 'onPlayChange / onTimeChange / onRetry',
					type: 'callbacks',
					description:
						'Playback state notifications and optional retry handler when media fails to load.',
				},
				{
					name: 'styles',
					type: 'StyleArg',
					description:
						"StyleX overrides for the root container, composed after Glaze's.",
				},
			],
		},
		{
			name: 'videoPlayerStyle(options) & attachVideoPlayer(root, options)',
			description:
				'`@celados/glaze/stylex/video-player` exports the StyleX part functions; `@celados/glaze/motion/video-player` exports the framework-neutral filmstrip spring, frame extractor, loupe painter, Bayer veil and Web Audio helpers.',
			props: [],
		},
	],
}

export default page
