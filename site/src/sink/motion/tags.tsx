import { IconGripVertical, IconX } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import {
	bindDrag,
	bindDragPreview,
	dragThreshold,
	type DragPreview,
} from '@ui-sdk/core'
import { createSignal, For, onCleanup } from 'solid-js'

const LABELS = ['Urgent', 'Research', 'Copy']

const preview = ':is([data-drag-preview])'

const pop = stylex.keyframes({ from: { opacity: 0, scale: 0.85 } })

const s = stylex.create({
	tags: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		width: '100%',
		maxWidth: 250,
	},
	chips: { display: 'flex', flexWrap: 'wrap', gap: 6 },
	chip: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 4,
		height: 28,
		paddingInline: '6px 10px',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.round,
		backgroundColor: colors.card,
		color: colors.cardForeground,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		cursor: {
			default: 'grab',
			':is([data-used])': 'default',
			[preview]: 'grabbing',
		},
		touchAction: 'none',
		userSelect: 'none',
		opacity: {
			default: null,
			':is([data-dragging])': 0.4,
			':is([data-used])': 0.4,
		},
		scale: {
			default: null,
			[preview]: 1.06,
			':is([data-drag-preview][data-over])': 0.96,
		},
		boxShadow: {
			default: null,
			[preview]: `0 12px 24px -10px ${colors.scrim}`,
		},
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
		transitionProperty: 'opacity, scale',
		transitionDuration: motion.moderateDuration,
	},
	grip: { color: colors.mutedForeground },
	task: {
		padding: 14,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: {
			default: shadows.shadow4,
			':is([data-over])': `${shadows.shadow4}, 0 0 0 2px ${brand.accent}`,
		},
		scale: { default: null, ':is([data-over])': 1.02 },
		transitionProperty: 'box-shadow, scale',
		transitionDuration: motion.moderateSpringDuration,
		transitionTimingFunction: motion.moderateSpringEasing,
	},
	title: {
		margin: 0,
		marginBottom: 10,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
	},
	list: {
		display: 'flex',
		flexWrap: 'wrap',
		gap: 6,
		minHeight: 24,
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	tag: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 2,
		height: 24,
		paddingInline: '8px 4px',
		borderRadius: shape.chip,
		backgroundColor: `color-mix(in oklab, ${brand.accent} 14%, transparent)`,
		color: brand.text,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		animationName: pop,
		animationDuration: motion.slowSpringDuration,
		animationTimingFunction: motion.slowSpringEasing,
	},
	remove: {
		display: 'grid',
		placeItems: 'center',
		width: 18,
		height: 18,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.chipRemove,
		backgroundColor: {
			default: 'transparent',
			':hover': {
				default: 'transparent',
				'@media (hover: hover) and (pointer: fine)': `color-mix(in oklab, ${brand.accent} 18%, transparent)`,
			},
		},
		color: 'inherit',
		cursor: 'pointer',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
	},
})

/** Drag a label onto the task (a copy follows the pointer), or focus it and press Enter. */
export default function TagDrop() {
	const [tags, setTags] = createSignal<string[]>(['Web'])
	let card: HTMLDivElement | undefined
	let stop: (() => void) | undefined
	onCleanup(() => stop?.())

	const add = (tag: string) =>
		setTags((current) => (current.includes(tag) ? current : [...current, tag]))

	const down = (event: PointerEvent, tag: string) => {
		if (event.button !== 0 || tags().includes(tag)) return
		const el = event.currentTarget as HTMLButtonElement
		const from = { x: event.clientX, y: event.clientY }
		let dragged: DragPreview | undefined
		let over = false
		const clear = () => {
			dragged?.remove()
			dragged = undefined
			el.removeAttribute('data-dragging')
			card?.removeAttribute('data-over')
		}
		stop?.()
		const end = bindDrag(el, event, {
			threshold: dragThreshold,
			cancelOnEscape: true,
			onStart: () => {
				dragged = bindDragPreview(el, from)
				el.setAttribute('data-dragging', '')
			},
			onMove: ({ x, y }) => {
				dragged?.move(x, y)
				const rect = card?.getBoundingClientRect()
				over =
					!!rect &&
					x >= rect.left &&
					x <= rect.right &&
					y >= rect.top &&
					y <= rect.bottom
				card?.toggleAttribute('data-over', over)
				dragged?.el.toggleAttribute('data-over', over)
			},
			onEnd: (_event, canceled) => {
				if (dragged && over && !canceled) add(tag)
				clear()
			},
		})
		stop = () => {
			end()
			clear()
		}
	}

	return (
		<div {...stylex.props(s.tags)}>
			<div {...stylex.props(s.chips)} role="group" aria-label="Labels">
				<For each={LABELS}>
					{(tag) => (
						<button
							type="button"
							{...stylex.props(s.chip)}
							data-used={tags().includes(tag) ? '' : undefined}
							aria-disabled={tags().includes(tag) ? 'true' : undefined}
							aria-label={`${tag}, drag onto the task or press Enter`}
							onPointerDown={(event) => down(event, tag)}
							onKeyDown={(event) => {
								if (event.key === 'Enter' || event.key === ' ') {
									event.preventDefault()
									add(tag)
								}
							}}
						>
							<IconGripVertical
								size={14}
								aria-hidden="true"
								{...stylex.props(s.grip)}
							/>
							{tag}
						</button>
					)}
				</For>
			</div>
			<div ref={(el) => (card = el)} {...stylex.props(s.task)}>
				<p {...stylex.props(s.title)}>Redesign pricing page</p>
				<ul {...stylex.props(s.list)} aria-label="Task labels">
					<For each={tags()}>
						{(tag) => (
							<li {...stylex.props(s.tag)}>
								{tag}
								<button
									type="button"
									{...stylex.props(s.remove)}
									aria-label={`Remove ${tag}`}
									onClick={() =>
										setTags((current) => current.filter((t) => t !== tag))
									}
								>
									<IconX size={14} />
								</button>
							</li>
						)}
					</For>
				</ul>
			</div>
		</div>
	)
}
