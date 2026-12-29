import { createSignal } from 'solid-js'

import {
	SurfaceContent,
	SurfaceProvider,
	useSurface,
	useSurfaceScope,
} from '../../../../src/components/surface'

export const claim = '[data-testid="surfaces"] [data-testid^="surface-"]'

function SurfaceReadout(props: { id: string; tag?: string }) {
	const level = useSurface()
	const scope = useSurfaceScope()
	return (
		<div data-testid={props.id}>
			{props.tag ? `${props.tag}:` : ''}level-{level}:
			{scope ? 'scoped' : 'none'}
		</div>
	)
}

export function Fixture() {
	const [open, setOpen] = createSignal(false)
	const label = () => 'raised'
	return (
		<section data-testid="surfaces">
			<SurfaceProvider value={2}>
				<SurfaceReadout id="surface-outer" />
				<SurfaceContent level={3} state={{ mode: open() ? label() : 'rest' }}>
					{(state) => <SurfaceReadout id="surface-inner" tag={state.mode} />}
				</SurfaceContent>
			</SurfaceProvider>
			<button type="button" onClick={() => setOpen(true)}>
				Raise surface state
			</button>
		</section>
	)
}
