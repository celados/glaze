import * as stylex from '@stylexjs/stylex'
import { createSignal, For, onSettled } from 'solid-js'

import { motion } from '../../src/components/motion'
import { attachFluidDot, attachFluidGroup } from '../../src/motion/fluid/group'
import { motion as motionTokens } from '../../src/styles/tokens.stylex'
import { checkboxStyle } from '../../src/stylex/checkbox'
import { fluidHoverHighlight } from '../../src/stylex/fluid-hover'
import { fluidGroupProbeStyles as s } from './fluid-group-probe.stylex'

// `motion/group` driven directly (tests/storybook/fluid-group.spec.ts): the
// attachment's return is the cleanup, arrow keys pass over a disabled row and
// leave a handled key alone, a dynamic highlight keeps its inline variable, and
// the dot reads `data-checked` by presence. The fast tier's duration variable is
// printed so the spec can write it as a minifier would.
const rows = ['Ada', 'Grace (disabled)', 'Linus']

export function FluidGroupProbe() {
	const c = checkboxStyle()
	const [dotChecked, setDotChecked] = createSignal(true)
	const [cleanupType, setCleanupType] = createSignal('')
	let list: HTMLDivElement | undefined
	let cleanup: (() => void) | undefined
	onSettled(() => {
		if (!list) return
		const group = attachFluidGroup(list, {
			selection: 'multiple',
			keyboard: 'focus',
			highlight: fluidHoverHighlight(s.tint('rgb(255, 0, 0)')),
			selected: c.groupSelected(),
			ring: c.groupRing(),
		})
		cleanup = group
		setCleanupType(typeof group)
		return () => cleanup?.()
	})
	const dot = motion((element: HTMLElement) => attachFluidDot(element))
	return (
		<div>
			<div ref={(element) => (list = element)} {...stylex.props(s.list)}>
				<For each={rows}>
					{(name, index) => (
						<div
							tabindex={index() === 1 ? -1 : 0}
							data-fluid-hover-index={index()}
							data-disabled={index() === 1 ? '' : undefined}
							data-testid={`row-${index()}`}
							// The app takes ArrowUp on the last row (a native listener:
							// Solid's `onKeyDown` is delegated to the document and runs
							// after the group's): the group leaves it.
							ref={(element: HTMLElement) =>
								element.addEventListener('keydown', (event) => {
									if (index() === 2 && event.key === 'ArrowUp')
										event.preventDefault()
								})
							}
							{...stylex.props(s.row)}
						>
							{name}
						</div>
					)}
				</For>
			</div>
			<output data-testid="fast-duration">
				{motionTokens.fastSpringDuration}
			</output>
			<output data-readout>{cleanupType()}</output>
			<button
				type="button"
				onClick={() => {
					cleanup?.()
					cleanup = undefined
				}}
			>
				Detach
			</button>
			<button type="button" onClick={() => setDotChecked((v) => !v)}>
				Toggle dot
			</button>
			<span
				ref={dot}
				data-testid="dot"
				data-checked={dotChecked() ? '' : undefined}
				{...stylex.props(s.dot, s.tint('rgb(0, 0, 255)'))}
			/>
		</div>
	)
}
