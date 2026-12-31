import {
	VideoPlayer,
	type VideoCaption,
	type VideoChapter,
} from '@celados/glaze/video-player'

import demoVideoUrl from './demo.mp4?inline'

const chapters: readonly VideoChapter[] = [
	{ time: 0, title: 'Opening' },
	{ time: 3, title: 'Filmstrip Scrubber' },
	{ time: 6, title: 'Return Bookmark' },
	{ time: 9, title: 'Bayer Buffering' },
]

const captions: readonly VideoCaption[] = [
	{
		start: 0,
		end: 3,
		text: 'At rest, a 3px hairline segmented by chapter micro-gaps.',
	},
	{
		start: 3,
		end: 6,
		text: 'Hover or scrub to spring open the 38px optical filmstrip and loupe.',
	},
	{
		start: 6,
		end: 9,
		text: 'Jumps over 2.5s leave an amber return bookmark — press B to jump back.',
	},
	{
		start: 9,
		end: 12,
		text: 'Buffering breathes through an 8×8 Bayer veil at 0% CPU when idle.',
	},
]

export default function Basic() {
	return (
		<VideoPlayer
			src={demoVideoUrl}
			poster="/media/video-player/poster.jpg"
			chapters={chapters}
			captions={captions}
			muted
			label="Product walkthrough"
		/>
	)
}
