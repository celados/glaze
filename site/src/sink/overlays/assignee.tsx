// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §19 (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): a Popover holding a Command list, an assignee picker. The rows carry an avatar,
// which Glaze's CommandItem (glyph and label only) does not take: they are UI SDK's command
// item parts wearing Glaze's command row look.
import {
	Command,
	CommandEmpty,
	CommandInput,
	CommandList,
} from '@celados/glaze/command'
import { IconCheck, IconChevronDown } from '@celados/glaze/icons'
import { Popover, PopoverContent, PopoverTrigger } from '@celados/glaze/popover'
import { commandStyle } from '@celados/glaze/stylex/command'
import { surface } from '@celados/glaze/stylex/surface'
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
import {
	CommandItem,
	CommandItemText,
	type CommandItemTextState,
} from '@ui-sdk/solid/command'
import { createSignal, For, Show } from 'solid-js'

import { Avatar } from './shared'

const assignees = [
	{ id: 'amara', name: 'Amara Diallo', initials: 'AD' },
	{ id: 'kenji', name: 'Kenji Sato', initials: 'KS' },
	{ id: 'elif', name: 'Elif Kaya', initials: 'EK' },
	{ id: 'owen', name: 'Owen Price', initials: 'OP' },
	{ id: 'yusuf', name: 'Yusuf Demir', initials: 'YD' },
]

const canHover = '@media (hover: hover) and (pointer: fine)'
const open = ':is([data-open])'

const s = stylex.create({
	issue: {
		boxSizing: 'border-box',
		width: '100%',
		maxWidth: 252,
		padding: 16,
		borderRadius: shape.panel,
	},
	id: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		margin: 0,
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	prio: {
		width: 8,
		height: 8,
		borderRadius: 2,
		backgroundColor: danger.primary,
	},
	title: {
		margin: 0,
		marginBlock: '8px 16px',
		fontSize: typography.fontSize6,
		fontVariationSettings: font.semibold,
		lineHeight: 1.35,
	},
	assignee: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 8,
		boxSizing: 'border-box',
		height: 34,
		paddingBlock: 0,
		paddingInline: '5px 12px',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: {
			default: colors.border,
			[open]: colors.borderStrong,
			':hover': {
				default: null,
				[canHover]: colors.borderStrong,
			},
		},
		borderRadius: shape.round,
		backgroundColor: { default: 'transparent', [open]: colors.active },
		color: colors.cardForeground,
		fontFamily: font.sans,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		cursor: 'pointer',
		transitionProperty: 'background-color, border-color',
		transitionDuration: motion.fastDuration,
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	caret: { width: 14, height: 14, color: colors.mutedForeground },
	nobody: {
		display: 'inline-block',
		flex: 'none',
		boxSizing: 'border-box',
		width: 24,
		height: 24,
		borderWidth: 1.5,
		borderStyle: 'dashed',
		borderColor: colors.mutedForeground,
		borderRadius: '50%',
	},
	pop: { width: 240 },
	popBody: { padding: 0 },
	command: {
		borderRadius: 0,
		backgroundColor: 'transparent',
		boxShadow: 'none',
	},
	list: { maxHeight: 232 },
	emptyLine: { paddingBlock: 20, paddingInline: 12 },
	row: { gap: 10 },
	check: {
		flex: 'none',
		width: 14,
		height: 14,
		marginInlineStart: 'auto',
		color: brand.accent,
	},
})

/** Open the picker, type a name and press Enter; the popover closes on the pick. */
export default function Assignee() {
	const [open, setOpen] = createSignal(false)
	const [who, setWho] = createSignal<string | null>('kenji')
	const person = () => assignees.find((a) => a.id === who())
	const look = commandStyle()

	return (
		<div {...surface({ level: 2 }, s.issue)}>
			<p {...stylex.props(s.id)}>
				<span aria-hidden="true" {...stylex.props(s.prio)} />
				ENG-482 · Urgent
			</p>
			<p {...stylex.props(s.title)}>Webhook retries drop payloads</p>
			<Popover open={open()} onOpenChange={setOpen}>
				<PopoverTrigger
					aria-label={`Assignee: ${person()?.name ?? 'nobody'}`}
					{...stylex.props(s.assignee)}
				>
					<Show
						when={person()}
						fallback={<span aria-hidden="true" {...stylex.props(s.nobody)} />}
					>
						{(p) => <Avatar initials={p().initials} size="sm" />}
					</Show>
					{person()?.name ?? 'Unassigned'}
					<IconChevronDown aria-hidden="true" {...stylex.props(s.caret)} />
				</PopoverTrigger>
				<PopoverContent
					side="bottom"
					align="start"
					collisionPadding={12}
					aria-label="Assign"
					styles={s.pop}
					contentStyles={s.popBody}
				>
					<Command
						defaultValue={who() ?? 'none'}
						onAction={(value) => {
							setWho(value === 'none' ? null : value)
							setOpen(false)
						}}
						styles={s.command}
					>
						<CommandInput aria-label="Assign to" placeholder="Assign to…" />
						<CommandEmpty styles={s.emptyLine}>
							No teammate by that name
						</CommandEmpty>
						<CommandList styles={s.list}>
							<CommandItem
								value="none"
								label="No assignee"
								{...look.item(s.row)}
							>
								<span aria-hidden="true" {...stylex.props(s.nobody)} />
								<RowText />
							</CommandItem>
							<For each={assignees}>
								{(a) => (
									<CommandItem
										value={a.id}
										label={a.name}
										{...look.item(s.row)}
									>
										<Avatar initials={a.initials} size="sm" />
										<RowText />
										<Show when={a.id === who()}>
											<IconCheck
												role="img"
												aria-label="Current"
												{...stylex.props(s.check)}
											/>
										</Show>
									</CommandItem>
								)}
							</For>
						</CommandList>
					</Command>
				</PopoverContent>
			</Popover>
		</div>
	)
}

/** A row's label, the part the search matched in Glaze's mark. */
function RowText() {
	const look = commandStyle()
	return (
		<CommandItemText {...look.itemText()}>
			{(state: CommandItemTextState) => (
				<For each={state.segments}>
					{(segment) => (
						// Read the segment in JSX: a <For> callback body is not a tracking scope.
						<>
							{segment.match ? (
								<mark {...look.mark()}>{segment.text}</mark>
							) : (
								segment.text
							)}
						</>
					)}
				</For>
			)}
		</CommandItemText>
	)
}
