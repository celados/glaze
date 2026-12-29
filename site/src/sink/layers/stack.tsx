import {
	AlertDialog,
	AlertDialogBackdrop,
	AlertDialogClose,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogTitle,
	createConfirm,
	type ConfirmOptions,
} from '@celados/glaze/alert-dialog'
import { IconChevronDown, IconFileText, IconTrash } from '@celados/glaze/icons'
import {
	Menu,
	MenuContent,
	MenuItem,
	MenuSeparator,
	MenuTrigger,
} from '@celados/glaze/menu'
import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from '@celados/glaze/popover'
import { button } from '@celados/glaze/stylex/button'
import { kbd } from '@celados/glaze/stylex/kbd'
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
import { createOverlays } from '@ui-sdk/solid/overlays'
import { useShortcut, useShortcutHint } from '@ui-sdk/solid/shortcuts'
import { createMemo, createSignal, For, Show } from 'solid-js'

type Person = { name: string; initials: string; role: string }

const peopleSeed: Person[] = [
	{ name: 'Amara Diallo', initials: 'AD', role: 'Can edit' },
	{ name: 'Kenji Sato', initials: 'KS', role: 'Can view' },
	{ name: 'Elif Kaya', initials: 'EK', role: 'Can view' },
]

const canHover = '@media (hover: hover) and (pointer: fine)'

const push = stylex.keyframes({
	from: { opacity: 0, translate: '0 6px' },
})

const s = stylex.create({
	stack: {
		display: 'grid',
		gridTemplateColumns: {
			default: 'minmax(0, 1fr) minmax(0, 1fr)',
			'@media (max-width: 640px)': 'minmax(0, 1fr)',
		},
		alignItems: 'center',
		gap: 18,
		width: '100%',
	},
	file: {
		display: 'flex',
		alignItems: 'center',
		gap: 10,
		padding: 12,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}, 0 6px 16px -10px ${colors.scrim}`,
		fontSize: typography.fontSize5,
	},
	fileIcon: {
		display: 'grid',
		placeItems: 'center',
		flex: 'none',
		width: 38,
		height: 38,
		borderRadius: shape.small,
		backgroundColor: danger.soft,
		color: danger.text,
	},
	fileText: {
		flex: 1,
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0,
	},
	fileName: {
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
	},
	meta: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	pop: { width: 'min(290px, calc(100vw - 32px))' },
	popBody: { gap: 0 },
	people: {
		display: 'flex',
		flexDirection: 'column',
		marginBlock: '8px 0',
		marginInline: 0,
		padding: 0,
		listStyle: 'none',
	},
	person: {
		display: 'flex',
		alignItems: 'center',
		gap: 9,
		minHeight: 40,
	},
	avatar: {
		display: 'inline-grid',
		placeItems: 'center',
		flex: 'none',
		width: 26,
		height: 26,
		borderRadius: shape.round,
		backgroundColor: colors.muted,
		color: colors.mutedForeground,
		fontFamily: font.sans,
		fontSize: typography.fontSize1,
		fontVariationSettings: font.semibold,
		lineHeight: 1,
	},
	name: {
		flex: 1,
		minWidth: 0,
		fontSize: typography.fontSize4,
		whiteSpace: 'nowrap',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
	},
	role: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 4,
		height: 28,
		paddingInline: 8,
		borderWidth: 0,
		borderRadius: shape.small,
		backgroundColor: {
			default: 'transparent',
			':is([data-open])': colors.hover,
			':hover': { default: null, [canHover]: colors.hover },
		},
		color: {
			default: colors.mutedForeground,
			':is([data-open])': colors.foreground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		fontFamily: font.sans,
		fontSize: typography.fontSize3,
		cursor: 'pointer',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	reset: { width: '100%' },
	layers: { display: 'flex', flexDirection: 'column', gap: 8 },
	layersLabel: {
		margin: 0,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	list: {
		display: 'flex',
		flexDirection: 'column-reverse',
		gap: 6,
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	layer: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		boxSizing: 'border-box',
		height: 34,
		paddingInline: '12px 8px',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.input,
		backgroundColor: colors.card,
		fontSize: typography.fontSize4,
		color: colors.mutedForeground,
		animationName: push,
		animationDuration: motion.moderateSpringDuration,
		animationTimingFunction: 'ease-out',
	},
	top: {
		borderColor: brand.accent,
		color: colors.cardForeground,
		fontVariationSettings: font.semibold,
	},
	empty: {
		borderStyle: 'dashed',
		backgroundColor: 'transparent',
		animationName: 'none',
	},
	confirmFooter: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
})

/** A share popover holding role menus and a confirm: Escape closes whichever layer is on top. */
export default function Stack() {
	// Per instance (the page is server-rendered): the confirm opens into a registry of its own,
	// and the Glaze AlertDialog below renders it.
	const confirmRemoval = createConfirm<ConfirmOptions>({
		overlays: createOverlays(),
	})
	const [people, setPeople] = createSignal(peopleSeed)
	const [sharing, setSharing] = createSignal(false)
	const [menuFor, setMenuFor] = createSignal<string | null>(null)
	const [asking, setAsking] = createSignal<string | null>(null)
	let content: HTMLDivElement | undefined
	const hint = useShortcutHint('mod+backspace')

	async function remove(name: string) {
		setAsking(name)
		const removed = await confirmRemoval({
			title: `Remove ${name}?`,
			description: 'They lose access to Q3 report.pdf right away.',
			confirmLabel: 'Remove',
		})
		setAsking(null)
		if (!removed) return
		const row = content?.querySelector(`[data-person="${CSS.escape(name)}"]`)
		const next = (
			row?.nextElementSibling ?? row?.previousElementSibling
		)?.querySelector('button')
		;(next ?? content)?.focus()
		setPeople((list) => list.filter((person) => person.name !== name))
	}

	// Belongs to the popover's layer: it runs only while the popover is open.
	useShortcut(
		'mod+backspace',
		() => {
			const row = document.activeElement?.closest<HTMLElement>('[data-person]')
			if (row?.dataset.person) void remove(row.dataset.person)
		},
		{ layer: () => content, description: 'Remove person' },
	)

	const layers = createMemo(() =>
		[
			sharing() && 'Share popover',
			menuFor() && `Role menu · ${menuFor()!.split(' ')[0]}`,
			asking() && `Confirm · Remove ${asking()!.split(' ')[0]}?`,
		].filter((layer): layer is string => !!layer),
	)

	return (
		<div {...stylex.props(s.stack)}>
			<div {...stylex.props(s.file)}>
				<span {...stylex.props(s.fileIcon)} aria-hidden="true">
					<IconFileText size={20} />
				</span>
				<span {...stylex.props(s.fileText)}>
					<span {...stylex.props(s.fileName)}>Q3 report.pdf</span>
					<span {...stylex.props(s.meta)}>
						Shared with {people().length}{' '}
						{people().length === 1 ? 'person' : 'people'}
					</span>
				</span>
				<Popover
					onOpenChange={(open) => {
						setSharing(open)
						if (!open) setMenuFor(null)
					}}
				>
					<PopoverTrigger
						render={(props) => (
							<button
								{...props}
								{...button({ size: 'compact', active: sharing() })}
							>
								Share
							</button>
						)}
					/>
					<PopoverContent
						ref={(el) => (content = el)}
						styles={s.pop}
						contentStyles={s.popBody}
						align="end"
						sideOffset={8}
						collisionPadding={12}
					>
						<PopoverTitle>Share report</PopoverTitle>
						<PopoverDescription>
							{hint.text()} removes the focused person.
						</PopoverDescription>
						<Show
							when={people().length}
							fallback={
								<button
									type="button"
									{...button({ variant: 'secondary' }, s.reset)}
									onClick={() => setPeople(peopleSeed)}
								>
									Invite everyone back
								</button>
							}
						>
							<ul {...stylex.props(s.people)}>
								<For each={people()} keyed={(person) => person.name}>
									{(person) => (
										<li {...stylex.props(s.person)} data-person={person().name}>
											<span {...stylex.props(s.avatar)} aria-hidden="true">
												{person().initials}
											</span>
											<span {...stylex.props(s.name)}>{person().name}</span>
											<Menu
												onOpenChange={(open) =>
													setMenuFor(open ? person().name : null)
												}
												onAction={(value) => {
													if (value === 'remove') {
														void remove(person().name)
														return
													}
													setPeople((list) =>
														list.map((other) =>
															other.name === person().name
																? { ...other, role: value }
																: other,
														),
													)
												}}
											>
												<MenuTrigger
													{...stylex.props(s.role)}
													aria-label={`${person().name}: ${person().role}`}
													aria-keyshortcuts={hint.ariaKeyshortcuts()}
												>
													{person().role}
													<IconChevronDown size={12} aria-hidden="true" />
												</MenuTrigger>
												<MenuContent
													align="end"
													sideOffset={4}
													collisionPadding={12}
												>
													<MenuItem value="Can edit" label="Can edit" />
													<MenuItem value="Can view" label="Can view" />
													<MenuSeparator />
													<MenuItem
														value="remove"
														label="Remove access"
														icon={IconTrash}
														destructive
													/>
												</MenuContent>
											</Menu>
										</li>
									)}
								</For>
							</ul>
						</Show>
						<AlertDialog controller={confirmRemoval.controller}>
							<AlertDialogBackdrop />
							<AlertDialogContent<ConfirmOptions>>
								{(state) => (
									<>
										<AlertDialogTitle>{state.payload?.title}</AlertDialogTitle>
										<AlertDialogDescription>
											{state.payload?.description}
										</AlertDialogDescription>
										<div {...stylex.props(s.confirmFooter)}>
											<AlertDialogClose
												render={(props) => (
													<button {...props} {...button({ variant: 'ghost' })}>
														Cancel
													</button>
												)}
											/>
											<AlertDialogClose
												value="confirm"
												render={(props) => (
													<button {...props} {...button({ color: 'danger' })}>
														{state.payload?.confirmLabel ?? 'Confirm'}
													</button>
												)}
											/>
										</div>
									</>
								)}
							</AlertDialogContent>
						</AlertDialog>
					</PopoverContent>
				</Popover>
			</div>
			<div {...stylex.props(s.layers)}>
				<p {...stylex.props(s.layersLabel)}>Open layers</p>
				<ol {...stylex.props(s.list)} aria-live="polite">
					<For
						each={layers()}
						fallback={<li {...stylex.props(s.layer, s.empty)}>Nothing open</li>}
					>
						{(layer, index) => (
							<li
								{...stylex.props(
									s.layer,
									index() === layers().length - 1 && s.top,
								)}
							>
								{layer}
								<Show when={index() === layers().length - 1}>
									<kbd {...kbd()}>Esc</kbd>
								</Show>
							</li>
						)}
					</For>
				</ol>
			</div>
		</div>
	)
}
