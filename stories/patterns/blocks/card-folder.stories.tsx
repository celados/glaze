import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { CardFolder } from '../../../patterns/blocks/card-folder'
import { DigitSwap } from '../../../patterns/effects/text-motion'
import { font } from '../../../src/styles/tokens.stylex'
import { previewStory } from '../../previews/preview-story'

const c = stylex.create({
	preview: {
		display: 'flex',
		minHeight: 288,
		width: '100%',
		alignItems: 'center',
		justifyContent: 'center',
		paddingInline: 24,
		paddingBlock: 36,
	},
	artwork: {
		position: 'relative',
		display: 'block',
		height: '100%',
		width: '100%',
		overflow: 'hidden',
		backgroundImage:
			'linear-gradient(135deg,#383a38 0%,#202120 48%,#111211 100%)',
		color: 'white',
	},
	artworkSvg: { position: 'absolute', inset: 0, height: '100%', width: '100%' },
	sheen: {
		position: 'absolute',
		inset: 0,
		backgroundImage:
			'radial-gradient(circle at 78% 8%,rgb(255 255 255 / .11),transparent 32%)',
	},
	artworkNumber: {
		position: 'absolute',
		left: '6%',
		top: '8%',
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
	},
	artworkName: {
		fontSize: 10,
		fontWeight: 500,
		textTransform: 'uppercase',
		letterSpacing: '.22em',
		color: 'rgb(255 255 255 / .55)',
	},
	artworkDigits: {
		fontFamily: font.mono,
		fontSize: 12,
		lineHeight: '16px',
		letterSpacing: '.13em',
	},
	white: { color: 'rgb(255 255 255 / .9)' },
	masked: { color: 'rgb(255 255 255 / .65)' },
	chip: {
		position: 'absolute',
		top: '8%',
		right: '7%',
		height: '20%',
		width: '13%',
		overflow: 'hidden',
		borderRadius: '18%',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: 'rgb(0 0 0 / .3)',
		backgroundImage:
			'linear-gradient(135deg,#f2f0ea 0%,#b9b7b1 45%,#e4e1d9 100%)',
	},
	chipVertical: {
		position: 'absolute',
		top: 0,
		bottom: 0,
		left: '50%',
		width: 1,
		translate: '-50% 0',
		backgroundColor: 'rgb(0 0 0 / .3)',
	},
	chipLine: {
		position: 'absolute',
		left: 0,
		right: 0,
		height: 1,
		backgroundColor: 'rgb(0 0 0 / .3)',
	},
	chipUpper: { top: '33.333333%' },
	chipLower: { bottom: '33.333333%' },
	chipEdge: {
		position: 'absolute',
		top: '50%',
		height: '34%',
		width: '28%',
		translate: '0 -50%',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: 'rgb(0 0 0 / .3)',
	},
	chipLeft: {
		left: 0,
		borderLeftWidth: 0,
		borderTopRightRadius: '35%',
		borderBottomRightRadius: '35%',
	},
	chipRight: {
		right: 0,
		borderRightWidth: 0,
		borderTopLeftRadius: '35%',
		borderBottomLeftRadius: '35%',
	},
	logo: {
		position: 'absolute',
		bottom: '9%',
		left: '6%',
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		fontSize: 18,
		lineHeight: '28px',
		fontWeight: 600,
		letterSpacing: '-.04em',
	},
	diamond: {
		display: 'block',
		width: 10,
		height: 10,
		rotate: '45deg',
		borderRadius: 2,
		backgroundColor: 'rgb(255 255 255 / .85)',
	},
	artworkMeta: {
		position: 'absolute',
		right: '7%',
		bottom: '10%',
		display: 'flex',
		alignItems: 'flex-end',
		gap: 20,
	},
	artworkColumn: { display: 'flex', flexDirection: 'column', gap: 4 },
	artworkEyebrow: {
		fontSize: 8,
		fontWeight: 500,
		textTransform: 'uppercase',
		letterSpacing: '.16em',
		color: 'rgb(255 255 255 / .4)',
	},
	artworkValue: {
		fontSize: 12,
		lineHeight: '16px',
		fontWeight: 500,
		color: 'rgb(255 255 255 / .9)',
		fontVariantNumeric: 'tabular-nums',
	},
	mono: { fontFamily: font.mono },
})

function CardArtwork(props: { detailsVisible: boolean }) {
	const key = () => (props.detailsVisible ? 'revealed' : 'masked'),
		direction = () =>
			props.detailsVisible ? ('up' as const) : ('down' as const)
	return (
		<span {...stylex.props(c.artwork)}>
			<svg
				aria-hidden="true"
				viewBox="0 0 640 404"
				{...stylex.props(c.artworkSvg)}
			>
				<For each={Array.from({ length: 18 }, (_, index) => 72 + index * 24)}>
					{(radius, index) => (
						<circle
							cx="-20"
							cy="-28"
							r={radius}
							fill="none"
							stroke="currentColor"
							stroke-opacity={0.32 - index() * 0.009}
							stroke-width="1.5"
						/>
					)}
				</For>
			</svg>
			<span {...stylex.props(c.sheen)} />
			<span {...stylex.props(c.artworkNumber)}>
				<span {...stylex.props(c.artworkName)}>Saurabh Chauhan</span>
				<DigitSwap
					value={
						props.detailsVisible ? '3745 6987 4096 0806' : '•••• •••• •••• 0806'
					}
					animationKey={key()}
					direction={direction()}
					suffixLength={4}
					glyphStyles={props.detailsVisible ? c.white : c.masked}
					suffixStyles={c.white}
					class={stylex.props(c.artworkDigits).class}
				/>
			</span>
			<span {...stylex.props(c.chip)}>
				<span {...stylex.props(c.chipVertical)} />
				<span {...stylex.props(c.chipLine, c.chipUpper)} />
				<span {...stylex.props(c.chipLine, c.chipLower)} />
				<span {...stylex.props(c.chipEdge, c.chipLeft)} />
				<span {...stylex.props(c.chipEdge, c.chipRight)} />
			</span>
			<span {...stylex.props(c.logo)}>
				beUI <span {...stylex.props(c.diamond)} />
			</span>
			<span {...stylex.props(c.artworkMeta)}>
				<span {...stylex.props(c.artworkColumn)}>
					<span {...stylex.props(c.artworkEyebrow)}>Expiry</span>
					<span {...stylex.props(c.artworkValue)}>08/29</span>
				</span>
				<span {...stylex.props(c.artworkColumn)}>
					<span {...stylex.props(c.artworkEyebrow)}>CVV</span>
					<DigitSwap
						value={props.detailsVisible ? '123' : '•••'}
						animationKey={key()}
						direction={direction()}
						class={stylex.props(c.artworkValue, c.mono).class}
					/>
				</span>
			</span>
		</span>
	)
}
function CardFolderPreview() {
	const [details, setDetails] = createSignal(false)
	return (
		<div {...stylex.props(c.preview)}>
			<CardFolder
				title="Saurabh Chauhan"
				cardNumber="3745 6987 4096 0806"
				expiry="08/29"
				cvv="123"
				detailsVisible={details()}
				onDetailsVisibleChange={setDetails}
				card={<CardArtwork detailsVisible={details()} />}
			/>
		</div>
	)
}

const meta = { title: 'Patterns/Blocks/Card Folder' } satisfies Meta

export default meta

/** A folding card sleeve with independently masked details. */
export const Default = previewStory(() => <CardFolderPreview />)
