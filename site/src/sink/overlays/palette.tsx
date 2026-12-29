// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §1 `Palette`
// (@ui-sdk/solid@0.1.0-beta.24, Apache-2.0): an always-open command palette with
// pages. Glaze's `Command` panel, empty line, list and groups carry the look;
// the rows (a count, an avatar), the field row (a page crumb before the input)
// and the pages are UI SDK's parts on Glaze's command style, since Glaze's
// styled rows and field take no free-form content.
import type { IconComponent } from '@celados/glaze/primitives/icon'

import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandGroupLabel,
	CommandList,
	createCommandController,
} from '@celados/glaze/command'
import {
	IconArrowLeft,
	IconCheck,
	IconChevronRight,
	IconCreditCard,
	IconFolder,
	IconMail,
	IconRocket,
	IconRotateCcw,
	IconSearch,
	IconSquareTerminal,
	IconUsers,
	IconVercel,
} from '@celados/glaze/icons'
import { commandStyle } from '@celados/glaze/stylex/command'
import { kbd } from '@celados/glaze/stylex/kbd'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { success } from '@celados/glaze/tokens/status.stylex'
import { dynamic, type JSX } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import {
	CommandInput,
	CommandItem,
	CommandItemIcon,
	CommandItemText,
	CommandPage,
	CommandShortcut,
	type CommandItemTextState,
} from '@ui-sdk/solid/command'
import { createSignal, For, Show } from 'solid-js'

import { Avatar, wait } from './shared'

type PaletteEntry = {
	value: string
	label: string
	icon: IconComponent
	page?: string
	shortcut?: string
	hint?: string
}

const paletteSuggested: PaletteEntry[] = [
	{
		value: 'deploy',
		label: 'Deploy to production',
		icon: IconRocket,
		shortcut: 'alt+shift+d',
	},
	{
		value: 'rollback',
		label: 'Roll back last deploy',
		icon: IconRotateCcw,
		shortcut: 'alt+shift+r',
	},
	{ value: 'logs', label: 'Tail production logs', icon: IconSquareTerminal },
]

const paletteNavigate: PaletteEntry[] = [
	{
		value: 'projects',
		label: 'Switch project…',
		icon: IconFolder,
		page: 'projects',
		hint: '4',
	},
	{
		value: 'people',
		label: 'Assign ENG-506 to…',
		icon: IconUsers,
		page: 'people',
	},
	{ value: 'invoices', label: 'Open invoices', icon: IconCreditCard },
	{ value: 'invite', label: 'Invite to workspace', icon: IconMail },
]

const paletteProjects = [
	{ value: 'atlas-api', detail: 'Go · iad1' },
	{ value: 'web-dashboard', detail: 'Next.js · edge' },
	{ value: 'billing-worker', detail: 'Rust · queue' },
	{ value: 'docs-site', detail: 'Astro · static' },
]

const palettePeople = [
	{ value: 'Priya Raman', initials: 'PR', detail: 'Backend' },
	{ value: 'Tomás Ortega', initials: 'TO', detail: 'Payments' },
	{ value: 'Mei Lin', initials: 'ML', detail: 'Design systems' },
]

const paletteResults: Record<string, string> = {
	deploy: 'Live on production in 38s',
	rollback: 'Rolled back to build 2207',
	logs: 'Streaming logs from 6 regions',
	invoices: 'Opened 3 unpaid invoices',
	invite: 'Invite link copied',
}

const pageTitles: Record<string, string> = {
	projects: 'Projects',
	people: 'Assign',
}

const look = commandStyle()

const rise = stylex.keyframes({
	from: { opacity: 0, transform: 'translateY(6px)' },
})

const s = stylex.create({
	panel: {
		width: '100%',
		maxWidth: 500,
		height: 'min(100%, 468px)',
		borderRadius: shape.panel,
	},
	crumb: {
		display: 'inline-flex',
		flex: 'none',
		alignItems: 'center',
		height: 24,
		paddingInline: 8,
		borderRadius: shape.small,
		backgroundColor: `color-mix(in oklab, ${brand.accent} 12%, transparent)`,
		color: colors.foreground,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
	},
	list: { flex: 1, minHeight: 0, maxHeight: 'none', paddingInline: 8 },
	mono: { fontFamily: font.mono, fontSize: typography.fontSize4 },
	hint: {
		flex: 'none',
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	foot: {
		display: 'flex',
		flex: 'none',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 12,
		height: 44,
		paddingInline: 16,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
		backgroundColor: `color-mix(in oklab, ${colors.muted} 45%, transparent)`,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	result: { minWidth: 0, overflow: 'hidden' },
	done: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 6,
		maxWidth: '100%',
		overflow: 'hidden',
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
		fontVariationSettings: font.semibold,
		color: {
			default: colors.foreground,
			':is([data-busy])': colors.mutedForeground,
		},
		animationName: rise,
		animationDuration: motion.slowDuration,
		animationTimingFunction: 'ease-out',
	},
	check: {
		flex: 'none',
		color: success.primary,
		display: { default: 'block', ':is([data-busy] *)': 'none' },
	},
	keys: { display: 'flex', flex: 'none', gap: 14 },
	key: { display: 'inline-flex', alignItems: 'center', gap: 6 },
})

type RowProps = {
	value: string
	/** The row's text, and what the search matches. */
	label: string
	page?: string
	shortcut?: string
	icon?: IconComponent
	/** Flips the glyph in right-to-left text (a back arrow). */
	mirror?: boolean
	/** Content before the text in place of a glyph (an avatar). */
	leading?: JSX.Element
	hint?: string
	mono?: boolean
}

/** A command row on Glaze's command look, with room for a count or an avatar. */
function Row(props: RowProps) {
	const Icon = dynamic(() => props.icon)
	return (
		<CommandItem
			value={props.value}
			label={props.label}
			page={props.page}
			shortcut={props.shortcut}
			{...look.item()}
		>
			<Show when={props.icon}>
				<CommandItemIcon mirror={props.mirror} {...look.itemIcon()}>
					<Icon aria-hidden="true" {...look.itemIconGlyph()} />
				</CommandItemIcon>
			</Show>
			{props.leading}
			{/* Segments are fresh objects per query: key them by position. */}
			<CommandItemText {...look.itemText(props.mono && s.mono)}>
				{(state: CommandItemTextState) => (
					<For each={state.segments} keyed={false}>
						{(segment) => (
							<Show when={segment().match} fallback={segment().text}>
								<mark {...look.mark()}>{segment().text}</mark>
							</Show>
						)}
					</For>
				)}
			</CommandItemText>
			<Show when={props.hint}>
				<span {...stylex.attrs(s.hint)}>{props.hint}</span>
			</Show>
			<Show when={props.shortcut}>
				<CommandShortcut {...look.shortcut()} />
			</Show>
			<Show when={props.page}>
				<IconChevronRight aria-hidden="true" {...look.pageGlyph()} />
			</Show>
		</CommandItem>
	)
}

function EntryRow(props: { entry: PaletteEntry }) {
	return (
		<Row
			value={props.entry.value}
			label={props.entry.label}
			icon={props.entry.icon}
			page={props.entry.page}
			shortcut={props.entry.shortcut}
			hint={props.entry.hint}
		/>
	)
}

export default function Palette() {
	const command = createCommandController()
	const [pages, setPages] = createSignal<string[]>([])
	const [result, setResult] = createSignal('')
	const [query, setQuery] = createSignal('')
	const page = () => pages().at(-1)
	const showVercel = () => {
		const typed = query().trim()
		return typed.length >= 3 && 'vercel'.startsWith(typed.toLowerCase())
	}

	async function run(value: string) {
		if (value === 'back') return command.pop()
		const on = page()
		if (on === 'projects') {
			setResult(`Switched to ${value}`)
		} else if (on === 'people') {
			setResult(`ENG-506 assigned to ${value}`)
		} else if (value === 'vercel') {
			setResult('Building on ▲…')
			await wait(900)
			setResult('▲ Ready. Deployed to production in 0.9s')
		} else if (value === 'deploy') {
			setResult('Deploying…')
			await wait(1200)
			setResult(paletteResults.deploy)
		} else {
			setResult(paletteResults[value] ?? value)
		}
		if (on) setPages([])
	}

	return (
		<Command
			controller={command}
			pages={pages()}
			onPagesChange={(next) => setPages(next)}
			onAction={run}
			onQueryChange={(next) => setQuery(next)}
			loop
			styles={s.panel}
		>
			<div {...look.field()}>
				<IconSearch aria-hidden="true" {...look.glass()} />
				<Show when={page()}>
					{(on) => <span {...stylex.attrs(s.crumb)}>{pageTitles[on()]}</span>}
				</Show>
				<CommandInput
					aria-label="Search commands"
					placeholder={page() ? 'Filter…' : 'Type a command or search…'}
					{...look.input()}
				/>
			</div>
			<CommandEmpty>Nothing matches that.</CommandEmpty>
			<CommandList styles={s.list}>
				<CommandPage>
					<CommandGroup>
						<CommandGroupLabel>Suggested</CommandGroupLabel>
						<For each={paletteSuggested}>
							{(entry) => <EntryRow entry={entry} />}
						</For>
					</CommandGroup>
					<CommandGroup>
						<CommandGroupLabel>Navigate</CommandGroupLabel>
						<For each={paletteNavigate}>
							{(entry) => <EntryRow entry={entry} />}
						</For>
					</CommandGroup>
					<Show when={showVercel()}>
						<Row value="vercel" label="vercel --prod" icon={IconVercel} mono />
					</Show>
				</CommandPage>
				<CommandPage value="projects">
					<For each={paletteProjects}>
						{(project) => (
							<Row
								value={project.value}
								label={project.value}
								icon={IconFolder}
								hint={project.detail}
								mono
							/>
						)}
					</For>
				</CommandPage>
				<CommandPage value="people">
					<For each={palettePeople}>
						{(person) => (
							<Row
								value={person.value}
								label={person.value}
								leading={<Avatar initials={person.initials} size="sm" />}
								hint={person.detail}
							/>
						)}
					</For>
				</CommandPage>
				<Show when={page()}>
					<Row value="back" label="Go back" icon={IconArrowLeft} mirror />
				</Show>
			</CommandList>
			<footer {...stylex.attrs(s.foot)}>
				<output {...stylex.attrs(s.result)}>
					<Show when={result()} keyed>
						{(text) => (
							<span
								data-busy={text.endsWith('…') ? '' : undefined}
								{...stylex.attrs(s.done)}
							>
								<IconCheck
									aria-hidden="true"
									size={13}
									{...stylex.attrs(s.check)}
								/>
								{text}
							</span>
						)}
					</Show>
				</output>
				<span {...stylex.attrs(s.keys)}>
					<span {...stylex.attrs(s.key)}>
						<kbd {...kbd()}>↵</kbd> Run
					</span>
					<Show when={page()}>
						<span {...stylex.attrs(s.key)}>
							<kbd {...kbd()}>⌫</kbd> Back
						</span>
					</Show>
				</span>
			</footer>
		</Command>
	)
}
