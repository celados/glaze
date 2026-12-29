import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { CylinderCarousel } from '~/patterns/effects/cylinder-carousel'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
		width: '100%',
	},
	card: (hue: number) => ({
		width: 120,
		height: 160,
		borderRadius: 20,
		display: 'flex',
		alignItems: 'flex-end',
		padding: 12,
		boxSizing: 'border-box',
		color: 'white',
		fontSize: typography.fontSize3,
		fontWeight: 600,
		backgroundImage: `linear-gradient(160deg, oklch(72% 0.15 ${hue}), oklch(45% 0.16 ${hue + 40}))`,
	}),
	caption: { fontSize: typography.fontSize2, color: colors.mutedForeground },
})

const albums = [
	{ title: 'Dawn', hue: 20 },
	{ title: 'Tide', hue: 220 },
	{ title: 'Moss', hue: 140 },
	{ title: 'Ember', hue: 40 },
	{ title: 'Dusk', hue: 290 },
	{ title: 'Frost', hue: 190 },
	{ title: 'Bloom', hue: 340 },
	{ title: 'Sand', hue: 80 },
]

export default function CylinderCarouselBasic() {
	const [index, setIndex] = createSignal(0)
	return (
		<div {...stylex.attrs(s.column)}>
			<CylinderCarousel
				aria-label="Albums"
				itemSize={120}
				visibleItems={5}
				height={220}
				onIndexChange={setIndex}
			>
				<For each={albums}>
					{(album) => (
						<div {...stylex.attrs(s.card(album.hue))}>{album.title}</div>
					)}
				</For>
			</CylinderCarousel>
			<span {...stylex.attrs(s.caption)}>
				{albums[index() % albums.length]!.title} · drag, or use the arrow keys
			</span>
		</div>
	)
}
