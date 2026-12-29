import type { JSX } from '@solidjs/web'

import { NavItem, NavMenu } from '@celados/glaze/nav-menu'
import { brand, colors, size } from '@celados/glaze/tokens.stylex'
import { useLocation } from '@solidjs/router'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal, For, onSettled, Show } from 'solid-js'

import { patternsIndex, sections, sink } from '../content/pages'
import { isRecent } from '../lib/new-pages'

const s = stylex.create({
	menu: { display: 'flex', flexDirection: 'column' },
	// A group as FF's SidebarGroup: 8px around its rows, and a labelled group
	// 16px above its label, so each section starts clear of the one before.
	group: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		padding: 8,
	},
	labelled: { paddingTop: 16 },
	// The label in the foreground (the group names are wayfinding), the count
	// muted on its right, lined up with the Search row's keycaps.
	label: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		height: 32,
		paddingInline: 8,
		color: colors.foreground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
	},
	count: {
		marginLeft: 'auto',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		minWidth: 20,
		height: 20,
		paddingInline: 4,
		boxSizing: 'border-box',
		color: colors.mutedForeground,
		fontVariantNumeric: 'tabular-nums',
	},
	// A hairline from the label's first letter to the count's last digit, 4px
	// above the first row so its hover fill clears the line.
	hairline: {
		height: 1,
		flexShrink: 0,
		marginLeft: 8,
		marginRight: 12,
		marginBottom: 2,
		backgroundColor: colors.border,
	},
	// FF's SidebarMenuButton: 8px in, 8px between the label and a mark after
	// it, the body line height.
	item: {
		gap: 8,
		paddingInline: 8,
		lineHeight: size.bodyLine,
	},
	// Storybook is another app: the row says so with a trailing arrow.
	external: {
		'::after': {
			content: '"↗"',
			marginLeft: 'auto',
			color: colors.mutedForeground,
		},
	},
})

const STORYBOOK = '/storybook/'

type Row = {
	href: string
	title: string
	module?: string
	external?: boolean
}

/** The rail's groups as rows: Sink, Patterns and Storybook head the first. */
const GROUPS = sections.map((section) => ({
	id: section.id,
	title: section.title,
	top: section.id === 'start',
	count: section.pages.length,
	rows: [
		...(section.id === 'start'
			? [
					sink,
					patternsIndex,
					{ href: STORYBOOK, title: 'Storybook', external: true },
				]
			: []),
		...section.pages,
	] as Row[],
}))

/** Every row the rail lists, in its order (the mobile menu's page name). */
export const railRows = GROUPS.flatMap((group) => group.rows)

/**
 * Every page, by group (FF's SiteNav): the top pages unlabelled, headed by
 * Sink in the slot of FF's Showcase row, Patterns (the patterns index) and
 * Storybook (a separate app, opened in a new tab) beside it, then each group
 * under its label, count and hairline. The desktop rail and the floating bar's
 * page menu. `query` (that menu's search field) keeps the rows whose title
 * holds what was typed and drops the groups left with none; `empty` stands in
 * when no row is left at all. A page out in the last 30 days carries FF's New
 * dot, in the accent.
 */
export function RailNav(props: { query?: string; empty?: JSX.Element }) {
	const location = useLocation()
	// The visitor's day, read after mount: the page is cached at the edge, so
	// the server never renders a dot that depends on the clock.
	const [now, setNow] = createSignal<number>()
	onSettled(() => {
		setNow(Date.now())
	})
	// One menu across every group, so the hover glides between them: each
	// row's index counts the rows left above it.
	const groups = createMemo(() => {
		const typed = (props.query ?? '').trim().toLowerCase()
		let index = 0
		return GROUPS.map((group) => ({
			...group,
			rows: group.rows
				.filter((row) => !typed || row.title.toLowerCase().includes(typed))
				.map((row) => ({ ...row, index: index++ })),
		})).filter((group) => group.rows.length > 0)
	})
	return (
		<Show when={groups().length > 0} fallback={props.empty}>
			<NavMenu
				activeSlug={location.pathname}
				aria-label="Documentation"
				styles={s.menu}
			>
				<For each={groups()}>
					{(group) => (
						<div {...stylex.attrs(s.group, !group.top && s.labelled)}>
							<Show when={!group.top}>
								<div {...stylex.attrs(s.label)}>
									{group.title}
									<span {...stylex.attrs(s.count)}>{group.count}</span>
								</div>
								<div aria-hidden="true" {...stylex.attrs(s.hairline)} />
							</Show>
							<For each={group.rows}>
								{(row) => (
									<Show
										when={row.external}
										fallback={
											<NavItem
												index={row.index}
												href={row.href}
												label={row.title}
												isNew={now() !== undefined && isRecent(row, now()!)}
												dotColor={brand.accent}
												styles={s.item}
											/>
										}
									>
										<NavItem
											index={row.index}
											href={row.href}
											target="_blank"
											rel="external noopener"
											label={row.title}
											styles={[s.item, s.external]}
										/>
									</Show>
								)}
							</For>
						</div>
					)}
				</For>
			</NavMenu>
		</Show>
	)
}
