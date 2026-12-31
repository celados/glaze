import { VideoPlayer } from '@celados/glaze/video-player'

export default function Minimal() {
	return (
		<VideoPlayer
			src="/media/video-player/demo.mp4"
			poster="/media/video-player/poster.jpg"
			aspectRatio="16 / 9"
			muted
			label="Widescreen preview"
		/>
	)
}
