import {
	IconFileImage,
	IconFileText,
	IconRotateCcw,
	IconTrash,
} from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	font,
	motion,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, flush, Show } from 'solid-js'

import { ConfirmParts, TRASH_TIMEOUT } from './trash-plan'

const emptiedHere = ':is([data-emptied] *)'
const armed = ':is([data-armed])'
const armedHere = ':is([data-armed] *)'

const drain = stylex.keyframes({
	from: { transform: 'scaleX(1)' },
	to: { transform: 'scaleX(0)' },
})

const s = stylex.create({
	trash: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		maxWidth: 262,
	},
	card: {
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow3,
	},
	head: {
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		paddingBlock: 10,
		paddingInline: 12,
	},
	icon: {
		display: 'grid',
		placeItems: 'center',
		flex: 'none',
		width: 32,
		height: 32,
		borderRadius: shape.container,
		backgroundColor: { default: danger.soft, [emptiedHere]: colors.muted },
		color: { default: danger.text, [emptiedHere]: colors.mutedForeground },
		transitionProperty: 'background-color, color',
		transitionDuration: motion.slowDuration,
	},
	text: {
		display: 'flex',
		flexDirection: 'column',
		gap: 1,
		minWidth: 0,
		lineHeight: 1.3,
	},
	name: {
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
	},
	meta: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	files: {
		display: 'grid',
		gridTemplateRows: { default: '1fr', [emptiedHere]: '0fr' },
		opacity: { default: 1, [emptiedHere]: 0 },
		transitionProperty: 'grid-template-rows, opacity',
		transitionDuration: motion.slowDuration,
	},
	list: {
		minHeight: 0,
		margin: 0,
		paddingBlock: 0,
		paddingInline: 6,
		overflow: 'hidden',
		listStyle: 'none',
	},
	file: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		height: 30,
		paddingInline: 8,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	lastFile: { marginBottom: 4 },
	fileIcon: { flex: 'none' },
	size: { marginInlineStart: 'auto' },
	confirm: {
		position: 'relative',
		height: 38,
		padding: 0,
		overflow: 'hidden',
		borderWidth: 0,
		borderRadius: shape.container,
		backgroundColor: {
			default: danger.soft,
			':hover': {
				default: null,
				'@media (hover: hover) and (pointer: fine)': danger.softActive,
			},
			[armed]: danger.primary,
		},
		boxShadow: {
			default: `inset 0 0 0 1px ${danger.border}`,
			[armed]: `0 8px 18px -8px ${danger.primary}`,
		},
		color: { default: danger.text, [armed]: danger.primaryForeground },
		fontFamily: font.sans,
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
		cursor: 'pointer',
		transform: {
			default: null,
			':active': {
				default: 'scale(0.98)',
				'@media (hover: hover) and (pointer: fine)': 'scale(0.98)',
			},
		},
		transitionProperty: 'background-color, color, box-shadow, transform',
		transitionDuration: motion.moderateDuration,
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	fill: {
		position: 'absolute',
		inset: 0,
		backgroundColor: 'rgb(255 255 255 / 0.16)',
		transform: 'scaleX(0)',
		transformOrigin: 'left',
		animationName: { default: null, [armedHere]: drain },
		animationDuration: '3000ms',
		animationTimingFunction: 'linear',
		animationFillMode: 'forwards',
	},
	labels: { position: 'relative', display: 'grid', height: '100%' },
	label: {
		display: 'grid',
		gridArea: '1 / 1',
		placeItems: 'center',
		opacity: { default: 1, [armedHere]: 0 },
		transform: { default: 'none', [armedHere]: 'translateY(-70%)' },
		transitionProperty: 'transform, opacity',
		transitionDuration: motion.slowDuration,
	},
	second: {
		opacity: { default: 0, [armedHere]: 1 },
		transform: { default: 'translateY(70%)', [armedHere]: 'none' },
	},
	undo: { height: 38 },
})

/** Press once to arm (the fill drains over three seconds), again to empty, Escape to disarm. */
export default function EmptyTrash() {
	const [emptied, setEmptied] = createSignal(false)
	let again: HTMLButtonElement | undefined
	let confirm: HTMLButtonElement | undefined
	// The pressed button unmounts, so focus goes to the one that replaces it.
	const swap = (next: boolean) => {
		setEmptied(next)
		flush()
		;(next ? again : confirm)?.focus()
	}
	return (
		<div {...stylex.attrs(s.trash)} data-emptied={emptied() || undefined}>
			<div {...stylex.attrs(s.card)}>
				<div {...stylex.attrs(s.head)}>
					<span {...stylex.attrs(s.icon)}>
						<IconTrash size={16} aria-hidden="true" />
					</span>
					<span {...stylex.attrs(s.text)}>
						<span {...stylex.attrs(s.name)}>Trash</span>
						<span {...stylex.attrs(s.meta)}>
							{emptied() ? 'Nothing in here' : '38 items · 1.2 GB'}
						</span>
					</span>
				</div>
				<div
					{...stylex.attrs(s.files)}
					aria-hidden={emptied() ? 'true' : undefined}
				>
					<ul {...stylex.attrs(s.list)}>
						<li {...stylex.attrs(s.file)}>
							<IconFileText
								size={16}
								aria-hidden="true"
								{...stylex.attrs(s.fileIcon)}
							/>
							<span>invoice-0923.pdf</span>
							<span {...stylex.attrs(s.size)}>2.1 MB</span>
						</li>
						<li {...stylex.attrs(s.file, s.lastFile)}>
							<IconFileImage
								size={16}
								aria-hidden="true"
								{...stylex.attrs(s.fileIcon)}
							/>
							<span>IMG_4471.heic</span>
							<span {...stylex.attrs(s.size)}>3.8 MB</span>
						</li>
					</ul>
				</div>
			</div>
			<Show
				when={emptied()}
				fallback={
					<ConfirmParts.Root
						ref={(el: HTMLButtonElement) => (confirm = el)}
						timeout={TRASH_TIMEOUT}
						onConfirm={() => swap(true)}
						{...stylex.attrs(s.confirm)}
					>
						{(state) => (
							<>
								<span {...stylex.attrs(s.fill)} aria-hidden="true" />
								<span {...stylex.attrs(s.labels)}>
									<span
										{...stylex.attrs(s.label)}
										aria-hidden={state.armed ? 'true' : undefined}
									>
										Empty trash
									</span>
									<span
										{...stylex.attrs(s.label, s.second)}
										aria-hidden={state.armed ? undefined : 'true'}
									>
										Press again to empty
									</span>
								</span>
							</>
						)}
					</ConfirmParts.Root>
				}
			>
				<button
					ref={(el) => (again = el)}
					type="button"
					{...button({ variant: 'secondary', leadingIcon: true }, s.undo)}
					onClick={() => swap(false)}
				>
					<IconRotateCcw aria-hidden="true" {...buttonStyle().icon()} />
					Put back 38 items
				</button>
			</Show>
		</div>
	)
}
