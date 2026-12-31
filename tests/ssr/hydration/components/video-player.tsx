import { VideoPlayer } from '../../../../src/components/video-player'
import demoVideoUrl from '../../../../stories/assets/video-player/demo.mp4'

export const claim = '[data-testid="video-players"] [data-slot="video-player"]'

export function Fixture() {
	return (
		<section data-testid="video-players">
			<VideoPlayer
				data-testid="hydrated-video-player"
				src={demoVideoUrl}
				label="Hydrated clip"
				muted
				chapters={[
					{ time: 0, title: 'Opening' },
					{ time: 5, title: 'Details' },
				]}
				captions={[{ start: 0, end: 5, text: 'Hydrated caption line.' }]}
			/>
		</section>
	)
}
