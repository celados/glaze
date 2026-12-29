import { IconPencil } from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import { input } from '@celados/glaze/stylex/input'
import { popoverStyle } from '@celados/glaze/stylex/popover'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { isDismissal } from '@ui-sdk/core'
import { createSignal, Show } from 'solid-js'

import { NotePopup } from './discard-plan'

const firstNote = 'Rotate after the 14:00 deploy.'
const canHover = '@media (hover: hover) and (pointer: fine)'

const nudge = stylex.keyframes({
	from: { opacity: 0, translate: '0 -4px' },
})

const s = stylex.create({
	task: {
		display: 'flex',
		flexDirection: 'column',
		gap: 12,
		width: '100%',
		maxWidth: 280,
		boxSizing: 'border-box',
		padding: 14,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}, 0 6px 16px -10px ${colors.scrim}`,
		fontSize: typography.fontSize5,
	},
	head: { display: 'flex', alignItems: 'flex-start', gap: 10 },
	check: {
		flex: 'none',
		boxSizing: 'border-box',
		width: 18,
		height: 18,
		marginTop: 1,
		borderWidth: 1.5,
		borderStyle: 'solid',
		borderColor: colors.mutedForeground,
		borderRadius: shape.small,
	},
	text: { display: 'flex', flexDirection: 'column' },
	title: { fontVariationSettings: font.semibold },
	meta: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	trigger: {
		display: 'flex',
		alignItems: 'flex-start',
		gap: 8,
		width: '100%',
		paddingBlock: 9,
		paddingInline: 10,
		borderWidth: 1,
		borderStyle: 'dashed',
		borderColor: {
			default: colors.border,
			':is([data-open])': colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.mutedForeground },
		},
		borderRadius: shape.input,
		backgroundColor: colors.muted,
		color: {
			default: colors.mutedForeground,
			':is([data-open])': colors.cardForeground,
			':hover': { default: null, [canHover]: colors.cardForeground },
		},
		fontFamily: font.sans,
		fontSize: typography.fontSize4,
		lineHeight: 1.4,
		textAlign: 'start',
		cursor: 'pointer',
		transitionProperty: 'border-color, color',
		transitionDuration: motion.fastDuration,
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	triggerIcon: { flex: 'none', marginTop: 2 },
	noteText: { minWidth: 0, overflowWrap: 'anywhere' },
	pop: {
		width: 'min(280px, calc(100vw - 32px))',
		boxSizing: 'border-box',
		padding: 14,
		// The arrow sits outside the panel's box.
		overflow: 'visible',
	},
	arrow: {
		position: 'absolute',
		width: 12,
		height: 12,
		backgroundColor: 'inherit',
		rotate: '45deg',
		borderColor: colors.border,
		borderStyle: 'solid',
		borderWidth: 0,
		top: { default: null, ':is([data-side="bottom"])': -6 },
		bottom: { default: null, ':is([data-side="top"])': -6 },
		borderTopWidth: { default: 0, ':is([data-side="bottom"])': 1 },
		borderLeftWidth: { default: 0, ':is([data-side="bottom"])': 1 },
		borderBottomWidth: { default: 0, ':is([data-side="top"])': 1 },
		borderRightWidth: { default: 0, ':is([data-side="top"])': 1 },
	},
	popTitle: { margin: 0 },
	popDesc: { marginBlock: '0 10px' },
	field: { resize: 'none' },
	actions: {
		display: 'flex',
		justifyContent: 'flex-end',
		gap: 6,
		marginTop: 10,
	},
	discard: {
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		marginTop: 10,
		paddingBlock: 8,
		paddingInline: '10px 8px',
		borderRadius: shape.input,
		backgroundColor: danger.soft,
		color: colors.foreground,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		animationName: nudge,
		animationDuration: '260ms',
		animationTimingFunction: 'ease-out',
	},
	discardActions: { display: 'flex', gap: 6 },
})

/** A note popover that, holding unsaved text, asks before Escape or an outside press drops it. */
export default function Note() {
	const [note, setNote] = createSignal(firstNote)
	const [draft, setDraft] = createSignal(firstNote)
	const [asking, setAsking] = createSignal(false)
	let field!: HTMLTextAreaElement
	const po = popoverStyle()

	return (
		<div {...stylex.attrs(s.task)}>
			<div {...stylex.attrs(s.head)}>
				<span {...stylex.attrs(s.check)} aria-hidden="true" />
				<span {...stylex.attrs(s.text)}>
					<span {...stylex.attrs(s.title)}>Rotate the staging keys</span>
					<span {...stylex.attrs(s.meta)}>Due today · Infra</span>
				</span>
			</div>
			<NotePopup.Root
				onOpenChange={(open, details) => {
					if (open) {
						setDraft(note())
						setAsking(false)
						return
					}
					if (isDismissal(details.reason) && draft() !== note()) {
						details.cancel()
						if (
							details.reason === 'escape-key' ||
							details.reason === 'outside-press'
						) {
							setAsking(true)
						}
					}
				}}
			>
				<NotePopup.Trigger {...stylex.attrs(s.trigger)}>
					<IconPencil
						size={13}
						aria-hidden="true"
						{...stylex.attrs(s.triggerIcon)}
					/>
					<span {...stylex.attrs(s.noteText)}>{note() || 'Add a note'}</span>
				</NotePopup.Trigger>
				<NotePopup.Content
					{...po.content(s.pop)}
					sideOffset={10}
					collisionPadding={12}
				>
					<NotePopup.Arrow {...stylex.attrs(s.arrow)} />
					<NotePopup.Title {...po.title(s.popTitle)}>Edit note</NotePopup.Title>
					<NotePopup.Description {...po.description(s.popDesc)}>
						Only your team sees it.
					</NotePopup.Description>
					<textarea
						ref={field}
						{...input({ multiline: true }, s.field)}
						aria-label="Note"
						rows={3}
						value={draft()}
						onInput={(event) => {
							setDraft(event.currentTarget.value)
							setAsking(false)
						}}
					/>
					<Show
						when={asking()}
						fallback={
							<div {...stylex.attrs(s.actions)}>
								<NotePopup.Close
									{...button({ variant: 'secondary', size: 'compact' })}
								>
									Cancel
								</NotePopup.Close>
								<NotePopup.Close
									{...button({ size: 'compact' })}
									onClick={() => setNote(draft().trim())}
								>
									Save
								</NotePopup.Close>
							</div>
						}
					>
						<div {...stylex.attrs(s.discard)} role="alert">
							<span>Discard changes?</span>
							<span {...stylex.attrs(s.discardActions)}>
								<button
									type="button"
									{...button({ variant: 'secondary', size: 'compact' })}
									onClick={() => {
										setAsking(false)
										field.focus()
									}}
								>
									Keep editing
								</button>
								<NotePopup.Close
									{...button({ size: 'compact', color: 'danger' })}
								>
									Discard
								</NotePopup.Close>
							</span>
						</div>
					</Show>
				</NotePopup.Content>
			</NotePopup.Root>
		</div>
	)
}
