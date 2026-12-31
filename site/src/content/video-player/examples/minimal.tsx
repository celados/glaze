import { VideoPlayer } from '@celados/glaze/video-player'

import demoVideoUrl from './demo.mp4?inline'

export default function Minimal() {
	return (
		<VideoPlayer
			src={demoVideoUrl}
			poster="/media/video-player/poster.jpg"
			aspectRatio="16 / 9"
			muted
			label="Widescreen preview"
		/>
	)
}
