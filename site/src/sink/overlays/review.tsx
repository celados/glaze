// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §8 (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): tooltips with shortcut hints, bound with useShortcut.
import type { JSX } from '@solidjs/web'

import { IconChevronDown, IconChevronUp, IconEye } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	shadows,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger, success } from '@celados/glaze/tokens/status.stylex'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'
import { useShortcut } from '@ui-sdk/solid/shortcuts'
import { createSignal, For } from 'solid-js'

const diffFiles = [
	{ path: 'src/api/handlers.ts', add: 24, del: 9 },
	{ path: 'src/lib/ratelimit.ts', add: 61, del: 0 },
	{ path: 'test/ratelimit.test.ts', add: 38, del: 2 },
	{ path: 'package.json', add: 1, del: 1 },
]

const s = stylex.create({
	root: { width: '100%', maxWidth: 250 },
	bar: {
		display: 'flex',
		alignItems: 'center',
		gap: 2,
		padding: 4,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow2,
	},
	sep: {
		width: 1,
		height: 18,
		marginInline: 4,
		backgroundColor: colors.border,
	},
	count: {
		marginInlineStart: 'auto',
		paddingInlineEnd: 10,
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
	},
	path: {
		marginBlock: '18px 0',
		overflow: 'hidden',
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
		fontFamily: font.mono,
		fontSize: 15,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
	},
	stats: {
		display: 'flex',
		gap: 8,
		marginBlock: '6px 0',
		fontFamily: font.mono,
		fontSize: 12.5,
		lineHeight: 1.3,
	},
	add: {
		color: `color-mix(in oklch, ${success.primary} 80%, ${colors.cardForeground})`,
	},
	del: {
		color: `color-mix(in oklch, ${danger.primary} 80%, ${colors.cardForeground})`,
	},
	viewed: {
		marginInlineStart: 'auto',
		fontFamily: font.sans,
		color: colors.mutedForeground,
	},
	progress: {
		display: 'grid',
		gridTemplateColumns: 'repeat(4, 1fr)',
		gap: 4,
		marginTop: 12,
	},
	step: {
		height: 4,
		borderRadius: 2,
		backgroundColor: {
			default: `color-mix(in oklab, ${colors.cardForeground} 18%, transparent)`,
			':is([data-current])': `color-mix(in oklab, ${colors.cardForeground} 45%, transparent)`,
			':is([data-viewed])': brand.accent,
		},
		transitionProperty: 'background-color',
		transitionDuration: motion.moderateDuration,
	},
})

function ToolButton(props: {
	label: string
	keys: string
	onPress: () => void
	pressed?: boolean
	children: JSX.Element
}) {
	return (
		<Tooltip shortcut={props.keys} delay={300}>
			<TooltipTrigger
				aria-label={props.label}
				aria-pressed={
					props.pressed === undefined
						? undefined
						: props.pressed
							? 'true'
							: 'false'
				}
				onClick={() => props.onPress()}
				render={(trigger) => (
					<button
						{...trigger}
						{...button({
							variant: props.pressed ? 'primary' : 'ghost',
							iconOnly: true,
						})}
					/>
				)}
			>
				{props.children}
			</TooltipTrigger>
			<TooltipContent sideOffset={8}>{props.label}</TooltipContent>
		</Tooltip>
	)
}

/** j / k move between files and v marks one viewed, while focus is in the tile. */
export default function DiffToolbar() {
	const [index, setIndex] = createSignal(0)
	const [viewed, setViewed] = createSignal<number[]>([])
	// Read on each key press, never rendered: the shortcuts work only from inside the tile.
	let inside = false
	const when = () => inside
	const prev = () => setIndex((i) => Math.max(0, i - 1))
	const next = () => setIndex((i) => Math.min(diffFiles.length - 1, i + 1))
	const toggle = () => {
		const current = index()
		setViewed((list) =>
			list.includes(current)
				? list.filter((i) => i !== current)
				: [...list, current],
		)
	}

	useShortcut('k', prev, { when, description: 'Previous file' })
	useShortcut('j', next, { when, description: 'Next file' })
	useShortcut('v', toggle, { when, description: 'Mark file viewed' })

	const file = () => diffFiles[index()]!
	return (
		<div
			{...stylex.attrs(s.root)}
			onFocusIn={() => (inside = true)}
			onFocusOut={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget as Node | null))
					inside = false
			}}
		>
			<div role="toolbar" aria-label="Review" {...stylex.attrs(s.bar)}>
				<ToolButton label="Previous file" keys="k" onPress={prev}>
					<IconChevronUp {...buttonStyle().icon()} />
				</ToolButton>
				<ToolButton label="Next file" keys="j" onPress={next}>
					<IconChevronDown {...buttonStyle().icon()} />
				</ToolButton>
				<span aria-hidden="true" {...stylex.attrs(s.sep)} />
				<ToolButton
					label="Mark viewed"
					keys="v"
					onPress={toggle}
					pressed={viewed().includes(index())}
				>
					<IconEye {...buttonStyle().icon()} />
				</ToolButton>
				<span {...stylex.attrs(s.count)}>
					{index() + 1} / {diffFiles.length}
				</span>
			</div>
			<p aria-live="polite" {...stylex.attrs(s.path)}>
				{file().path}
			</p>
			<p {...stylex.attrs(s.stats)}>
				<span {...stylex.attrs(s.add)}>+{file().add}</span>
				<span {...stylex.attrs(s.del)}>−{file().del}</span>
				<span {...stylex.attrs(s.viewed)}>
					{viewed().length} of {diffFiles.length} viewed
				</span>
			</p>
			<div aria-hidden="true" {...stylex.attrs(s.progress)}>
				<For each={diffFiles}>
					{(_, i) => (
						<span
							data-viewed={viewed().includes(i()) || undefined}
							data-current={i() === index() || undefined}
							{...stylex.attrs(s.step)}
						/>
					)}
				</For>
			</div>
		</div>
	)
}
