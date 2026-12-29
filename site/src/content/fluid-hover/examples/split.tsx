import type { JSX } from '@solidjs/web'

import {
	IconArrowLeft,
	IconBrain,
	IconChevronRight,
	IconMessageCircle,
	IconPlay,
	IconSquareLibrary,
	IconUser,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { Separator } from '@celados/glaze/separator'
import {
	fluidHoverHighlight,
	fluidHoverItem,
	fluidHoverList,
} from '@celados/glaze/stylex/fluid-hover'
import { text } from '@celados/glaze/stylex/text'
import {
	colors,
	font,
	motion as tier,
	shape,
	size,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

const s = stylex.create({
	panel: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		boxSizing: 'border-box',
		width: 260,
		maxWidth: '100%',
		paddingBlock: 8,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		backgroundColor: colors.background,
	},
	group: { display: 'flex', flexDirection: 'column', gap: 4, paddingInline: 8 },
	label: { paddingInline: 8, paddingBlock: 4 },
	list: { display: 'flex', flexDirection: 'column', gap: 2 },
	row: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		width: '100%',
		height: size.control,
		paddingInline: 8,
		borderStyle: 'none',
		borderRadius: shape.item,
		backgroundColor: 'transparent',
		color: colors.mutedForeground,
		fontFamily: font.sans,
		fontSize: size.text,
		lineHeight: size.bodyLine,
		textAlign: 'start',
		cursor: { default: 'pointer', ':disabled': 'default' },
		opacity: { default: null, ':disabled': 0.5 },
	},
	sub: { paddingInlineStart: 32 },
	current: {
		backgroundColor: colors.active,
		color: colors.foreground,
		fontVariationSettings: font.semibold,
	},
	chevron: {
		marginInlineStart: 'auto',
		transitionProperty: 'rotate',
		transitionDuration: tier.colorFade,
	},
	open: { rotate: '90deg' },
})

/**
 * The rows that are alternatives to each other share one list, the parent's
 * children included; the Account rows are a list of their own, so the
 * highlight never crosses the divider. Disabled rows are skipped.
 */
function List(props: { children: JSX.Element }) {
	return (
		<div
			ref={motion((list) =>
				attachFluidHover(list, { highlight: fluidHoverHighlight() }),
			)}
			{...fluidHoverList(s.list)}
		>
			{props.children}
		</div>
	)
}

const workspace = [
	{ label: 'Agents', icon: IconBrain },
	{ label: 'Knowledge', icon: IconSquareLibrary, disabled: true },
	{ label: 'Runs', icon: IconPlay },
]
const account = [
	{ label: 'Profile', icon: IconUser },
	{ label: 'Log out', icon: IconArrowLeft },
]

export default function FluidHoverSplit() {
	const [open, setOpen] = createSignal(true)
	const [current, setCurrent] = createSignal('Today')
	const chats = ['Today', 'Yesterday']
	// Rows are numbered in order: the chats only while Chat is open.
	const after = (i: number) => 1 + (open() ? chats.length : 0) + i
	return (
		<nav aria-label="Agent" {...stylex.props(s.panel)}>
			<div {...stylex.props(s.group)}>
				<span {...text({ role: 'caption', tone: 'muted' }, s.label)}>
					Workspace
				</span>
				<List>
					<button
						type="button"
						aria-expanded={open() ? 'true' : 'false'}
						onClick={() => setOpen((value) => !value)}
						{...fluidHoverItem(0, s.row)}
					>
						<IconMessageCircle size={16} aria-hidden="true" />
						Chat
						<IconChevronRight
							size={16}
							aria-hidden="true"
							{...stylex.props(s.chevron, open() && s.open)}
						/>
					</button>
					<Show when={open()}>
						<For each={chats}>
							{(label, i) => (
								<button
									type="button"
									aria-current={current() === label ? 'page' : undefined}
									onClick={() => setCurrent(label)}
									{...fluidHoverItem(
										1 + i(),
										s.row,
										s.sub,
										current() === label && s.current,
									)}
								>
									{label}
								</button>
							)}
						</For>
					</Show>
					<For each={workspace}>
						{(row, i) => (
							<button
								type="button"
								disabled={row.disabled}
								aria-current={current() === row.label ? 'page' : undefined}
								onClick={() => setCurrent(row.label)}
								{...fluidHoverItem(
									after(i()),
									s.row,
									current() === row.label && s.current,
								)}
							>
								<row.icon size={16} aria-hidden="true" />
								{row.label}
							</button>
						)}
					</For>
				</List>
			</div>
			<Separator />
			<div {...stylex.props(s.group)}>
				<span {...text({ role: 'caption', tone: 'muted' }, s.label)}>
					Account
				</span>
				<List>
					<For each={account}>
						{(row, i) => (
							<button
								type="button"
								aria-current={current() === row.label ? 'page' : undefined}
								onClick={() => setCurrent(row.label)}
								{...fluidHoverItem(
									i(),
									s.row,
									current() === row.label && s.current,
								)}
							>
								<row.icon size={16} aria-hidden="true" />
								{row.label}
							</button>
						)}
					</For>
				</List>
			</div>
		</nav>
	)
}
