import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, onSettled } from 'solid-js'

import { InfiniteMasonry } from '~/patterns/blocks/infinite-masonry'

const s = stylex.create({
	gallery: { width: '100%' },
	header: {
		marginBottom: 12,
		display: 'flex',
		alignItems: 'flex-end',
		justifyContent: 'space-between',
		gap: 16,
		paddingInline: 4,
	},
	title: {
		margin: 0,
		fontSize: 14,
		lineHeight: '20px',
		fontWeight: 600,
		color: colors.foreground,
	},
	caption: {
		margin: 0,
		marginTop: 2,
		fontSize: 12,
		lineHeight: '16px',
		color: colors.mutedForeground,
	},
	count: {
		margin: 0,
		fontFamily: font.mono,
		fontSize: 12,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	feed: { height: 480 },
	figure: {
		margin: 0,
		overflow: 'hidden',
		borderRadius: 16,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		backgroundColor: colors.card,
	},
	art: (height: number, hue: number) => ({
		height,
		backgroundImage: `linear-gradient(160deg, oklch(82% 0.1 ${hue}), oklch(55% 0.14 ${hue + 50}))`,
	}),
	figcaption: {
		display: 'flex',
		justifyContent: 'space-between',
		gap: 12,
		padding: 12,
		fontSize: 14,
		color: colors.foreground,
	},
	category: {
		fontSize: 10,
		textTransform: 'uppercase',
		letterSpacing: '.05em',
		color: colors.mutedForeground,
	},
})

type Tile = {
	id: string
	title: string
	category: string
	height: number
	hue: number
}

const kinds = [
	{ title: 'Soft geometry', category: 'Architecture', height: 260 },
	{ title: 'Open horizon', category: 'Landscape', height: 190 },
	{ title: 'Working rhythm', category: 'Workspace', height: 230 },
	{ title: 'Shared table', category: 'Studio', height: 300 },
	{ title: 'In session', category: 'People', height: 210 },
	{ title: 'After hours', category: 'Office', height: 280 },
]
const PAGE = 6
const MAX = 42

const tiles = (start: number, count: number): Tile[] =>
	Array.from({ length: count }, (_, offset) => {
		const index = start + offset
		const kind = kinds[index % kinds.length]!
		return {
			...kind,
			id: `tile-${index}`,
			title: `${kind.title} ${Math.floor(index / kinds.length) + 1}`,
			hue: (index * 47) % 360,
		}
	})

export default function InfiniteMasonryBasic() {
	const [items, setItems] = createSignal(tiles(0, 12))
	const [loading, setLoading] = createSignal(false)
	let timer: ReturnType<typeof setTimeout> | undefined
	onSettled(() => () => clearTimeout(timer))
	// A fake request: the next page arrives after 650ms.
	const loadMore = () => {
		if (loading() || items().length >= MAX) return
		setLoading(true)
		timer = setTimeout(() => {
			setItems((current) => [
				...current,
				...tiles(current.length, Math.min(PAGE, MAX - current.length)),
			])
			setLoading(false)
		}, 650)
	}
	return (
		<div {...stylex.attrs(s.gallery)}>
			<div {...stylex.attrs(s.header)}>
				<div>
					<p {...stylex.attrs(s.title)}>Visual index</p>
					<p {...stylex.attrs(s.caption)}>Scroll to load the next page</p>
				</div>
				<p {...stylex.attrs(s.count)}>{items().length} items</p>
			</div>
			<InfiniteMasonry
				items={items()}
				getItemKey={(item) => item.id}
				renderItem={(item) => (
					<figure {...stylex.attrs(s.figure)}>
						<div {...stylex.attrs(s.art(item().height, item().hue))} />
						<figcaption {...stylex.attrs(s.figcaption)}>
							<span>{item().title}</span>
							<span {...stylex.attrs(s.category)}>{item().category}</span>
						</figcaption>
					</figure>
				)}
				onLoadMore={loadMore}
				hasMore={items().length < MAX}
				loading={loading()}
				estimateSize={(item) => item.height + 46}
				ariaLabel="Gallery"
				styles={s.feed}
			/>
		</div>
	)
}
