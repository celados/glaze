import type { JSX } from '@solidjs/web'

import { colors, font, shape, typography } from '@celados/glaze/tokens.stylex'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { For, useContext } from 'solid-js'

import type { Tile as TileData } from './types'

import { SettingsContext } from '../lib/settings-context'
import { toneStyles } from './tone'

const s = stylex.create({
	grid: {
		display: 'grid',
		gridTemplateColumns: `repeat(auto-fill, minmax(288px, 1fr))`,
		gridAutoRows: 320,
		gridAutoFlow: 'dense',
		gap: 14,
	},
	tile: {
		position: 'relative',
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0,
		overflow: 'hidden',
		borderRadius: shape.sheet,
		colorScheme: colors.scheme,
		color: colors.cardForeground,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
	},
	wide: {
		gridColumn: { default: null, '@media (min-width: 640px)': 'span 2' },
	},
	tall: { gridRow: 'span 2' },
	stage: {
		position: 'relative',
		flex: 1,
		minHeight: 0,
		display: 'grid',
		placeItems: 'center',
		paddingBlock: '22px 16px',
		paddingInline: 22,
		overflow: 'hidden',
	},
	copy: { paddingBlock: '0 18px', paddingInline: 20 },
	title: {
		margin: 0,
		fontSize: typography.fontSize5,
		lineHeight: 1.35,
		color: colors.mutedForeground,
		textWrap: 'pretty',
	},
	strong: {
		fontVariationSettings: font.semibold,
		color: colors.cardForeground,
	},
	uses: {
		display: 'flex',
		gap: 4,
		marginTop: 7,
		overflowX: 'auto',
		scrollbarWidth: 'none',
		maskImage:
			'linear-gradient(to right, black calc(100% - 28px), transparent)',
	},
	use: {
		flex: 'none',
		paddingInline: 7,
		lineHeight: '20px',
		borderRadius: shape.chip,
		boxShadow: `inset 0 0 0 1px ${colors.border}`,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		color: colors.mutedForeground,
	},
})

/** The bento: tiles flow into 288px-wide, 320px-tall cells (upstream's row height), sized ones span two. */
export function TileGrid(props: { children?: JSX.Element }) {
	return <div {...stylex.props(s.grid)}>{props.children}</div>
}

/** Every tile shares this frame; the variety lives inside. */
export function Tile(props: { tile: TileData }) {
	const Demo = dynamic(() => props.tile.Demo)
	const settings = useContext(SettingsContext)!.settings
	return (
		<article
			id={props.tile.id}
			data-size={props.tile.size ?? 's'}
			data-tone={props.tile.tone ?? 'white'}
			{...stylex.props(
				...toneStyles(props.tile.tone ?? 'white', settings().mode),
				s.tile,
				(props.tile.size === 'wide' || props.tile.size === 'large') && s.wide,
				(props.tile.size === 'tall' || props.tile.size === 'large') && s.tall,
			)}
		>
			<div {...stylex.props(s.stage)}>
				<Demo />
			</div>
			<footer {...stylex.props(s.copy)}>
				<p {...stylex.props(s.title)}>
					<strong {...stylex.props(s.strong)}>{props.tile.title}</strong>{' '}
					{props.tile.blurb}
				</p>
				<div {...stylex.props(s.uses)} aria-label="Uses">
					<For each={props.tile.uses}>
						{(name) => <code {...stylex.props(s.use)}>{name}</code>}
					</For>
				</div>
			</footer>
		</article>
	)
}
