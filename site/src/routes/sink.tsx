import { colors, typography } from '@celados/glaze/tokens.stylex'
import { Meta, Title } from '@solidjs/meta'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { Tile, TileGrid } from '../sink/tile'
import { tiles } from '../sink/tiles'

const s = stylex.create({
	page: {
		paddingInline: { default: 16, '@media (min-width: 640px)': 28 },
		paddingBlock: '40px 96px',
		display: 'flex',
		flexDirection: 'column',
		gap: 28,
	},
	head: { display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 640 },
	title: {
		margin: 0,
		fontSize: typography.fontSize8,
		lineHeight: typography.lineHeight8,
		letterSpacing: typography.letterSpacing8,
	},
	lede: {
		margin: 0,
		color: colors.mutedForeground,
		fontSize: typography.fontSize6,
	},
	link: { color: 'inherit' },
})

export default function Sink() {
	return (
		<section {...stylex.attrs(s.page)}>
			<Title>Sink · Glaze</Title>
			<Meta
				name="description"
				content="Working surfaces built from UI SDK behaviors and Glaze components."
			/>
			<header {...stylex.attrs(s.head)}>
				<h1 {...stylex.attrs(s.title)}>Sink</h1>
				<p {...stylex.attrs(s.lede)}>
					Working surfaces built from UI SDK behaviors and Glaze components.
					Ported from the{' '}
					<a {...stylex.attrs(s.link)} href="https://ui-sdk.dev/sink">
						UI SDK sink
					</a>{' '}
					(Apache-2.0).
				</p>
			</header>
			<TileGrid>
				<For each={tiles}>{(tile) => <Tile tile={tile} />}</For>
			</TileGrid>
		</section>
	)
}
