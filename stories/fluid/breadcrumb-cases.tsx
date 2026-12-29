import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { toSolid, type StyleProps } from '@celados/glaze/stylex/compose'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/solid/menu'
import { For, Show } from 'solid-js'

import {
	IconChevronRight,
	IconFolder,
	IconHome,
	IconMoreHorizontal,
} from '../../src/components/icons'
import { colors, shape, size } from '../../src/styles/tokens.stylex'
import { breadcrumb } from '../../src/stylex/breadcrumb'
import { popoverStyle } from '../../src/stylex/popover'

// Breadcrumb, style only (`stylex/breadcrumb`): the app writes the `<nav>`,
// the `<ol>` and its own links, and spreads the part functions. Each case is
// one of the old Breadcrumb stories (inheritance.md) in the new shape.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: size.gap },
	narrow: { width: 360, overflow: 'hidden' },
	menuItem: {
		display: 'flex',
		alignItems: 'center',
		height: size.segmentItem,
		paddingInline: size.itemPx,
		borderRadius: shape.item,
		cursor: 'pointer',
		// eslint-disable-next-line glaze-stylex/focus-outline -- the highlighted row (UI SDK's data-highlighted) is the focus style
		outline: 'none',
		backgroundColor: {
			default: 'transparent',
			':is([data-highlighted])': colors.hover,
		},
	},
})

/**
 * FF's gliding highlight across the crumbs: one surface sliding between the
 * links and menu buttons, from the public motion.
 */
const trailHover = (highlight: () => StyleProps) =>
	motion((list: HTMLOListElement) =>
		attachFluidHover(list, {
			rows: 'li > :is(a, button)',
			axis: 'x',
			highlight: highlight(),
		}),
	)

type Crumb = { label: string; href?: string; icon?: typeof IconHome }

/** A trail: links, then the current page. */
function Trail(props: {
	label?: string
	crumbs: Crumb[]
	compact?: boolean
	separator?: boolean
}) {
	const b = () => breadcrumb({ size: props.compact ? 'compact' : undefined })
	return (
		<nav aria-label={props.label ?? 'Breadcrumb'} {...b().root()}>
			<ol {...b().list()} ref={trailHover(() => b().highlight())}>
				<For each={props.crumbs}>
					{(crumb, index) => {
						const current = () => index() === props.crumbs.length - 1
						const Glyph = dynamic(() => crumb.icon)
						const body = () => (
							<>
								<Show when={crumb.icon}>
									<Glyph aria-hidden="true" {...b().icon()} />
								</Show>
								<span {...b().label()}>{crumb.label}</span>
								<Show when={props.separator !== false}>
									<IconChevronRight aria-hidden="true" {...b().separator()} />
								</Show>
							</>
						)
						return (
							<li {...b().item()}>
								<Show
									when={!current()}
									fallback={
										<span aria-current="page" {...b().page()}>
											{body()}
										</span>
									}
								>
									<a href={crumb.href ?? '#'} {...b().link()}>
										{body()}
									</a>
								</Show>
							</li>
						)
					}}
				</For>
			</ol>
		</nav>
	)
}

const trail: Crumb[] = [
	{ label: 'Home', href: '#home', icon: IconHome },
	{ label: 'Projects', href: '#projects', icon: IconFolder },
	{ label: 'Glaze', href: '#glaze' },
	{ label: 'Settings' },
]

/** Links with glyphs, then the current page. */
export function BreadcrumbDefault() {
	return <Trail crumbs={trail} />
}

/** `size: 'compact'` beside the default: 24px crumbs against 28px. */
export function BreadcrumbCompact() {
	return (
		<div {...stylex.attrs(s.column)}>
			<Trail label="Default trail" crumbs={trail} />
			<Trail label="Compact trail" crumbs={trail} compact />
		</div>
	)
}

/** No separator: the app leaves the chevron out. */
export function BreadcrumbPlain() {
	return <Trail crumbs={trail} separator={false} />
}

/** Long names: links stop at 12rem; the current page cuts where the row ends. */
export function BreadcrumbTruncation() {
	return (
		<div {...stylex.attrs(s.narrow)}>
			<Trail
				label="Long trail"
				crumbs={[
					{ label: 'Home', href: '#home' },
					{
						label: 'Quarterly planning and roadmap reviews',
						href: '#planning',
					},
					{ label: 'A very long current page name that cannot fit' },
				]}
			/>
		</div>
	)
}

/**
 * A step with siblings opens a menu, and a long trail's middle collapses into
 * an ellipsis that opens the hidden steps. Both are UI SDK's Menu
 * (`primitives/menu`) with the breadcrumb's `link()` on the trigger.
 */
export function BreadcrumbMenus() {
	const b = breadcrumb()
	const po = popoverStyle()
	const crumbMenu = (props: {
		trigger: 'label' | 'ellipsis'
		name: string
		items: string[]
	}) => (
		<Menu>
			<MenuTrigger
				{...b.link()}
				aria-label={props.trigger === 'ellipsis' ? props.name : undefined}
			>
				<Show
					when={props.trigger === 'label'}
					fallback={<IconMoreHorizontal aria-hidden="true" {...b.ellipsis()} />}
				>
					<span {...b.label()}>{props.name}</span>
				</Show>
				<IconChevronRight aria-hidden="true" {...b.separator()} />
			</MenuTrigger>
			<MenuContent {...po.content()}>
				<For each={props.items}>
					{(item) => (
						<MenuItem value={item} {...toSolid(stylex.props(s.menuItem))}>
							{item}
						</MenuItem>
					)}
				</For>
			</MenuContent>
		</Menu>
	)
	return (
		<nav aria-label="Breadcrumb with menus" {...b.root()}>
			<ol {...b.list()} ref={trailHover(() => b.highlight())}>
				<li {...b.item()}>
					<a href="#home" {...b.link()}>
						<span {...b.label()}>Home</span>
						<IconChevronRight aria-hidden="true" {...b.separator()} />
					</a>
				</li>
				<li {...b.item()}>
					{crumbMenu({
						trigger: 'ellipsis',
						name: 'Show 2 hidden steps',
						items: ['Workspace', 'Projects'],
					})}
				</li>
				<li {...b.item()}>
					{crumbMenu({
						trigger: 'label',
						name: 'Glaze',
						items: ['Glaze', 'Sigil', 'Pencil'],
					})}
				</li>
				<li {...b.item()}>
					<span aria-current="page" {...b.page()}>
						<span {...b.label()}>Settings</span>
						<IconChevronRight aria-hidden="true" {...b.separator()} />
					</span>
				</li>
			</ol>
		</nav>
	)
}

/** Right to left: the trail runs from the right and the chevrons mirror. */
export function BreadcrumbRtl() {
	return (
		<div dir="rtl">
			<Trail label="Right to left trail" crumbs={trail} />
		</div>
	)
}
