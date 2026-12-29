import { createSignal } from 'solid-js'

import { Marquee } from '../../../../src/components/marquee'

export const claim = '[data-testid="marquees"] [role="region"]'

export function Fixture() {
	const [vertical, setVertical] = createSignal(false)
	const [paused, setPaused] = createSignal(false)
	const duration = () => 18
	return (
		<section data-testid="marquees">
			<Marquee
				data-testid="marquee-conditional"
				aria-label="Partners"
				vertical={vertical()}
				reverse={vertical()}
				paused={paused()}
				pauseOnHover={!paused()}
				duration={paused() ? duration() : undefined}
			>
				<span>Acme</span>
				<span>Northwind</span>
			</Marquee>
			<button
				type="button"
				onClick={() => {
					setVertical(true)
					setPaused(true)
				}}
			>
				Pause vertical marquee
			</button>
		</section>
	)
}
