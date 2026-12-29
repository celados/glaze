import { motion } from '@celados/glaze/motion'
import { attachAspectRatioMotion } from '@celados/glaze/motion/aspect-ratio'
import {
	aspectRatio,
	aspectRatioFill,
} from '@celados/glaze/stylex/aspect-ratio'
import { button } from '@celados/glaze/stylex/button'
import { colors, shape } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16, width: 360 },
	row: { display: 'flex', flexWrap: 'wrap', gap: 8 },
	frame: { borderRadius: shape.panel, backgroundColor: colors.muted },
})

const ratios = [
	['16 / 9', 16 / 9],
	['1 / 1', 1],
	['4 / 3', 4 / 3],
	['3 / 4', 3 / 4],
] as const

const landscape = `data:image/svg+xml,${encodeURIComponent(
	`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7DB3E8"/><stop offset="1" stop-color="#F6D7B0"/></linearGradient></defs>
<rect width="900" height="600" fill="url(#g)"/>
<circle cx="660" cy="190" r="70" fill="#FFF3D6"/>
<path d="M0 470 L170 290 L300 410 L470 220 L650 430 L780 330 L900 440 V600 H0Z" fill="#3B5B7A"/>
<path d="M0 520 L200 400 L360 500 L560 380 L720 490 L900 410 V600 H0Z" fill="#26405A"/>
</svg>`,
)}`

export default function AspectRatioMotion() {
	const [ratio, setRatio] = createSignal(16 / 9)
	return (
		<div {...stylex.attrs(s.column)}>
			<div role="group" aria-label="Aspect ratio" {...stylex.attrs(s.row)}>
				<For each={ratios}>
					{([label, value]) => (
						<button
							type="button"
							aria-pressed={ratio() === value ? 'true' : 'false'}
							onClick={() => setRatio(value)}
							{...button({
								variant: ratio() === value ? 'primary' : 'secondary',
								size: 'compact',
							})}
						>
							{label}
						</button>
					)}
				</For>
			</div>
			<div
				ref={motion(attachAspectRatioMotion)}
				{...aspectRatio({ ratio: ratio() }, s.frame)}
			>
				<img
					src={landscape}
					alt="A mountain lake at sunrise"
					{...aspectRatioFill()}
				/>
			</div>
		</div>
	)
}
