import { createSignal } from 'solid-js'

import {
	Resizable,
	ResizableHandle,
	ResizablePanel,
} from '../../../../src/components/resizable'

export const claim = '[data-testid="resizables"] [role="separator"]'

export function Fixture() {
	const [vertical, setVertical] = createSignal(false)
	const [layout, setLayout] = createSignal([35, 65])
	const orientation = (): 'horizontal' | 'vertical' =>
		vertical() ? 'vertical' : 'horizontal'
	return (
		<section
			data-testid="resizables"
			style={{ width: '320px', height: '140px' }}
		>
			<Resizable
				data-testid="resizable-conditional"
				orientation={vertical() ? orientation() : 'horizontal'}
				layout={layout()}
				onLayoutChange={setLayout}
				disabled={vertical()}
			>
				<ResizablePanel id="left" minSize={20}>
					Files
				</ResizablePanel>
				<ResizableHandle aria-label="Resize panels" />
				<ResizablePanel id="right" minSize={20}>
					Editor
				</ResizablePanel>
			</Resizable>
			<button type="button" onClick={() => setVertical(true)}>
				Lock vertical split
			</button>
		</section>
	)
}
