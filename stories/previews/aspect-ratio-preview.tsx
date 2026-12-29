import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { motion } from '../../src/components/motion'
import { attachAspectRatioMotion } from '../../src/motion/fluid/aspect-ratio'
import { colors, font, shape } from '../../src/styles/tokens.stylex'
import {
	aspectRatio,
	aspectRatioFill,
	type AspectRatioFit,
} from '../../src/stylex/aspect-ratio'
import { button } from '../../src/stylex/button'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 20,
		width: 'min(100%, 480px)',
	},
	row: { display: 'flex', flexWrap: 'wrap', gap: 8 },
	grid: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
		gap: 20,
		width: 'min(100%, 720px)',
	},
	figure: { display: 'flex', flexDirection: 'column', gap: 8, margin: 0 },
	caption: {
		fontFamily: font.sans,
		fontSize: 12,
		color: colors.mutedForeground,
	},
	frame: {
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
	},
})

// A 3:2 landscape drawn as a data URI, so stories need no network. The
// concentric frame and corner ticks make the crop (cover) and the bars
// (contain) readable at any ratio.
const landscape = `data:image/svg+xml,${encodeURIComponent(
	`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7DB3E8"/><stop offset="1" stop-color="#F6D7B0"/></linearGradient></defs>
<rect width="900" height="600" fill="url(#g)"/>
<circle cx="660" cy="190" r="70" fill="#FFF3D6"/>
<path d="M0 470 L170 290 L300 410 L470 220 L650 430 L780 330 L900 440 V600 H0Z" fill="#3B5B7A"/>
<path d="M0 520 L200 400 L360 500 L560 380 L720 490 L900 410 V600 H0Z" fill="#26405A"/>
<rect x="12" y="12" width="876" height="576" fill="none" stroke="#fff" stroke-width="6"/>
<path d="M12 60V12H60M840 12H888V60M888 540V588H840M60 588H12V540" fill="none" stroke="#fff" stroke-width="14"/>
</svg>`,
)}`

// Keyed without spaces or slashes: Storybook's args URL form rejects them.
export const ratios = {
	'16-9': 16 / 9,
	'1-1': 1,
	'4-3': 4 / 3,
	'9-16': 9 / 16,
} as const
export type RatioName = keyof typeof ratios
export const ratioLabel = (name: RatioName) => name.replace('-', ' / ')

export type AspectRatioArgs = { ratio: RatioName; fit: AspectRatioFit }

const alt = 'A mountain lake at sunrise'

/** The frame with beUI's image: any ratio, cover crop by default. */
export function AspectRatioFrame(props: {
	ratio: number
	fit?: AspectRatioFit
	testId?: string
}) {
	return (
		<div
			ref={motion(attachAspectRatioMotion)}
			data-testid={props.testId ?? 'aspect-ratio-frame'}
			{...aspectRatio({ ratio: props.ratio }, s.frame)}
		>
			<img
				src={landscape}
				alt={alt}
				draggable="false"
				{...aspectRatioFill({ fit: props.fit })}
			/>
		</div>
	)
}

/** Switches the ratio live; the frame glides between shapes. */
export function AspectRatioPreview() {
	const [name, setName] = createSignal<RatioName>('16-9')
	return (
		<div {...stylex.props(s.column)}>
			<div role="group" aria-label="Aspect ratio" {...stylex.props(s.row)}>
				<For each={Object.keys(ratios) as RatioName[]}>
					{(item) => (
						<button
							type="button"
							aria-pressed={name() === item ? 'true' : 'false'}
							onClick={() => setName(item)}
							{...button({
								variant: name() === item ? 'primary' : 'secondary',
								size: 'compact',
							})}
						>
							{ratioLabel(item)}
						</button>
					)}
				</For>
			</div>
			<AspectRatioFrame ratio={ratios[name()]} testId="aspect-ratio-live" />
		</div>
	)
}

/** One frame per ratio of the Playground args. */
export function AspectRatioPlayground(props: AspectRatioArgs) {
	return (
		<div {...stylex.props(s.column)}>
			<AspectRatioFrame ratio={ratios[props.ratio]} fit={props.fit} />
		</div>
	)
}

/** Common ratios side by side. */
export function AspectRatioRatios() {
	return (
		<div {...stylex.props(s.grid)}>
			<For each={['16-9', '1-1', '4-3'] as RatioName[]}>
				{(item) => (
					<figure {...stylex.props(s.figure)}>
						<AspectRatioFrame
							ratio={ratios[item]}
							testId={`aspect-ratio-${item}`}
						/>
						<figcaption {...stylex.props(s.caption)}>
							{ratioLabel(item)}
						</figcaption>
					</figure>
				)}
			</For>
		</div>
	)
}

/** `cover` crops the image to fill; `contain` letterboxes it. */
export function AspectRatioFits() {
	return (
		<div {...stylex.props(s.grid)}>
			<For each={['cover', 'contain'] as AspectRatioFit[]}>
				{(fit) => (
					<figure {...stylex.props(s.figure)}>
						<AspectRatioFrame
							ratio={1}
							fit={fit}
							testId={`aspect-ratio-${fit}`}
						/>
						<figcaption {...stylex.props(s.caption)}>{fit}</figcaption>
					</figure>
				)}
			</For>
		</div>
	)
}
