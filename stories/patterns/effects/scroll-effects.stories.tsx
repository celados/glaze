import type { JSX } from '@solidjs/web'
import type { Meta } from 'storybook-solidjs-vite'

import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { motionValue, scroll } from 'motion'
import { createEffect, createSignal, For, onCleanup } from 'solid-js'

import {
	Parallax,
	ScrollProgress,
	ScrollReveal,
} from '../../../patterns/effects/scroll-effects'
import { previewStory } from '../../previews/preview-story'

// The site's Scroll Effects examples (site/src/content/patterns/scroll-effects),
// each inside a Glaze ScrollArea so the effect plays when the box scrolls: the
// preview page itself does not. The smooth-scroll example is its own story
// (smooth-scroll.stories.tsx).
const meta = { title: 'Patterns/Effects/Scroll Effects' } satisfies Meta

export default meta

const s = stylex.create({
	frame: {
		width: 'min(100%, 420px)',
		height: 360,
		borderRadius: 16,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
	},
	content: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
		padding: 16,
	},
	hint: {
		margin: 0,
		minHeight: 80,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
	spacer: { minHeight: 280 },
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
	},
	row: {
		padding: 16,
		borderRadius: 12,
		backgroundColor: colors.card,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		fontSize: typography.fontSize3,
	},
	stage: {
		position: 'relative',
		flexShrink: 0,
		width: '100%',
		height: 220,
		overflow: 'hidden',
		borderRadius: 16,
		backgroundColor: colors.muted,
	},
	layer: {
		position: 'absolute',
		insetInline: 0,
		display: 'flex',
		justifyContent: 'center',
	},
	far: { top: 40 },
	near: { top: 110 },
	sun: {
		width: 72,
		height: 72,
		borderRadius: 999,
		backgroundColor: 'oklch(80% 0.15 70)',
	},
	hill: {
		width: '140%',
		height: 200,
		borderRadius: '50%',
		backgroundColor: colors.foreground,
		opacity: 0.85,
	},
	progress: {
		position: 'absolute',
		top: 12,
		right: 12,
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
})

/** A scrolling box; `children` gets its viewport once it mounts. */
function ScrollFrame(props: {
	label: string
	children: (viewport: () => HTMLElement | null) => JSX.Element
}) {
	const [viewport, setViewport] = createSignal<HTMLElement | null>(null)
	return (
		<ScrollArea styles={s.frame}>
			<ScrollAreaViewport ref={setViewport} aria-label={props.label}>
				<ScrollAreaContent styles={s.content}>
					<p {...stylex.props(s.hint)}>Scroll inside the box</p>
					{props.children(viewport)}
					<div {...stylex.props(s.spacer)} />
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
		</ScrollArea>
	)
}

const steps = [
	'Plan the release',
	'Write the notes',
	'Tag the build',
	'Ship it',
]

/** Rows rise and sharpen as they scroll into view, and fade again on the way out. */
export const Reveal = previewStory(() => (
	<ScrollFrame label="Release steps">
		{(viewport) => (
			<div {...stylex.props(s.column)}>
				<For each={steps}>
					{(step, index) => (
						<ScrollReveal
							y={24}
							blur={6}
							delay={index() * 0.08}
							once={false}
							root={viewport}
						>
							<div {...stylex.props(s.row)}>{step}</div>
						</ScrollReveal>
					)}
				</For>
			</div>
		)}
	</ScrollFrame>
))

/** The sun and the hill move at different speeds; the ring shows the box's progress. */
export const ParallaxLayers = previewStory(
	() => {
		const progress = motionValue(0)
		return (
			<ScrollFrame label="Landscape">
				{(viewport) => {
					// The ring follows the box, not the page: track its viewport once mounted.
					createEffect(viewport, (container) => {
						if (!container) return
						return scroll((value: number) => progress.set(value), { container })
					})
					onCleanup(() => progress.destroy())
					return (
						<div {...stylex.props(s.stage)}>
							<Parallax
								speed={-0.4}
								styles={[s.layer, s.far]}
								container={viewport}
							>
								<div {...stylex.props(s.sun)} />
							</Parallax>
							<Parallax
								speed={0.15}
								styles={[s.layer, s.near]}
								container={viewport}
							>
								<div {...stylex.props(s.hill)} />
							</Parallax>
							<div {...stylex.props(s.progress)}>
								Box
								<ScrollProgress
									variant="circle"
									size={28}
									thickness={3}
									progress={progress}
								/>
							</div>
						</div>
					)
				}}
			</ScrollFrame>
		)
	},
	{ name: 'Parallax' },
)
