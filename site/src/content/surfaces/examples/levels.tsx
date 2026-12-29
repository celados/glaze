import type { JSX } from '@solidjs/web'

import { Slider } from '@celados/glaze/slider'
import { surface } from '@celados/glaze/stylex/surface'
import { text } from '@celados/glaze/stylex/text'
import { shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

const s = stylex.create({
	demo: {
		display: 'flex',
		flexDirection: 'column',
		gap: 24,
		width: '100%',
	},
	// The stage reserves the full 1→8 height (an invisible stack), so the
	// preview keeps its size while you drag.
	stage: {
		position: 'relative',
		width: '100%',
		maxWidth: 520,
		marginInline: 'auto',
	},
	ghost: { visibility: 'hidden', pointerEvents: 'none' },
	live: {
		position: 'absolute',
		inset: 0,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
	},
	box: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		padding: 24,
		borderRadius: shape.container,
	},
	inner: { width: 96, height: 96, boxSizing: 'border-box' },
	label: {
		position: 'absolute',
		top: 8,
		left: 10,
		opacity: 0,
		transitionProperty: 'opacity',
		transitionDuration: '150ms',
	},
	shown: { opacity: 1 },
	slider: {
		width: '100%',
		maxWidth: 520,
		marginInline: 'auto',
		paddingInline: 4,
		paddingBottom: 8,
		boxSizing: 'border-box',
	},
})

/**
 * Nested surfaces from `low` up to `high`, each one level off the one it sits
 * in. A surface's name shows while the pointer is over it.
 */
function stack(low: number, high: number, hovered: () => number | null) {
	let node: JSX.Element = null
	for (let level = high; level >= low; level--) {
		const inner = node
		const innermost = level === high
		node = (
			<div
				data-surface={level}
				{...surface(
					{ level, shadow: level === low ? 1 : 2 },
					s.box,
					innermost && s.inner,
				)}
			>
				<span
					{...text(
						{ role: 'caption', tone: 'muted' },
						s.label,
						hovered() === level && s.shown,
					)}
				>
					surface-{level}
				</span>
				{inner}
			</div>
		)
	}
	return node
}

export default function SurfacesLevels() {
	// Drag both knobs to pick the slice of the ladder to nest.
	const [range, setRange] = createSignal([1, 4])
	const [hovered, setHovered] = createSignal<number | null>(null)
	return (
		<div {...stylex.props(s.demo)}>
			<div {...stylex.props(s.stage)}>
				<div {...stylex.props(s.ghost)} aria-hidden="true">
					{stack(1, 8, () => null)}
				</div>
				<div
					{...stylex.props(s.live)}
					onPointerOver={(event) => {
						const target = event.target as HTMLElement
						const box = target.closest<HTMLElement>('[data-surface]')
						setHovered(box ? Number(box.dataset.surface) : null)
					}}
					onPointerLeave={() => setHovered(null)}
				>
					{stack(range()[0]!, range()[1]!, hovered)}
				</div>
			</div>
			<div {...stylex.props(s.slider)}>
				<Slider
					aria-label="Levels"
					value={range()}
					onValueChange={setRange}
					min={1}
					max={8}
					step={1}
					showSteps
				/>
			</div>
		</div>
	)
}
