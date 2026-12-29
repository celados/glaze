import {
	aspectRatio,
	aspectRatioFill,
} from '@celados/glaze/stylex/aspect-ratio'
import { colors, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	grid: {
		display: 'grid',
		gridTemplateColumns: '1fr 1fr',
		gap: 20,
		width: 420,
	},
	figure: { display: 'flex', flexDirection: 'column', gap: 8, margin: 0 },
	frame: { borderRadius: shape.panel, backgroundColor: colors.muted },
	caption: { fontSize: size.caption, color: colors.mutedForeground },
})

const landscape = `data:image/svg+xml,${encodeURIComponent(
	`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7DB3E8"/><stop offset="1" stop-color="#F6D7B0"/></linearGradient></defs>
<rect width="900" height="600" fill="url(#g)"/>
<circle cx="660" cy="190" r="70" fill="#FFF3D6"/>
<path d="M0 470 L170 290 L300 410 L470 220 L650 430 L780 330 L900 440 V600 H0Z" fill="#3B5B7A"/>
<path d="M0 520 L200 400 L360 500 L560 380 L720 490 L900 410 V600 H0Z" fill="#26405A"/>
</svg>`,
)}`

export default function AspectRatioFit() {
	return (
		<div {...stylex.props(s.grid)}>
			<For each={['cover', 'contain'] as const}>
				{(fit) => (
					<figure {...stylex.props(s.figure)}>
						<div {...aspectRatio({ ratio: 1 }, s.frame)}>
							<img src={landscape} alt="" {...aspectRatioFill({ fit })} />
						</div>
						<figcaption {...stylex.props(s.caption)}>{fit}</figcaption>
					</figure>
				)}
			</For>
		</div>
	)
}
