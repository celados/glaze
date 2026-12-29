import type { JSX } from '@solidjs/web'

import { IconArrowLeft, IconArrowRight } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { colors } from '@celados/glaze/tokens.stylex'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import { useNavigate } from '@solidjs/router'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { onSettled, Show, useContext } from 'solid-js'

import { pages } from '../content/pages'
import { SettingsContext } from '../lib/settings-context'
import { pageHeader } from '../styles/page-header'

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	// The title and the arrows share a row, centered on each other.
	row: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 16,
	},
	// The 36px buttons overhang the title's line instead of stretching the
	// row, so the description keeps its distance under the title.
	arrows: {
		display: 'flex',
		alignItems: 'center',
		gap: 4,
		flexShrink: 0,
		marginBlock: -8,
	},
	arrow: {
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
	},
})

/** The site's pages in reading order: home, then the rail top to bottom. */
const order = [
	{ href: '/', title: 'Home' },
	...pages.map(({ href, title }) => ({ href, title })),
]

/** Keys that belong to the control holding focus, never to page turns. */
const ARROW_OWNERS =
	'input, textarea, select, [contenteditable="true"], [data-keyboard-scope], [role=slider], [role=tablist], [role=radiogroup], [role=listbox], [role=menu], [role=menubar], [role=separator], [role=dialog], [role=grid]'

function Arrow(props: {
	to: { href: string; title: string } | undefined
	direction: 'previous' | 'next'
}) {
	const Icon = dynamic(() =>
		props.direction === 'previous' ? IconArrowLeft : IconArrowRight,
	)
	const look = () => button({ variant: 'ghost', iconOnly: true }, s.arrow)
	return (
		<Show
			when={props.to}
			fallback={
				<button
					type="button"
					disabled
					aria-label={`No ${props.direction} page`}
					{...look()}
				>
					<Icon {...buttonStyle().icon()} />
				</button>
			}
		>
			{(to) => (
				<Tooltip shortcut={props.direction === 'previous' ? '←' : '→'}>
					<TooltipTrigger
						render={(trigger) => (
							<a
								{...trigger}
								href={to().href}
								link
								aria-label={`${props.direction === 'previous' ? 'Previous' : 'Next'}: ${to().title}`}
								{...look()}
							>
								<Icon {...buttonStyle().icon()} />
							</a>
						)}
					/>
					<TooltipContent>{to().title}</TooltipContent>
				</Tooltip>
			)}
		</Show>
	)
}

/**
 * A page's title with FF's previous / next arrows beside it, and the ← and →
 * keys that turn the page (skipped while a field, a slider, a list, a menu, a
 * dialog or a preview has the keys).
 */
export function PageHeading(props: { href: string; children: JSX.Element }) {
	const navigate = useNavigate()
	const at = () => order.findIndex((page) => page.href === props.href)
	const previous = () => (at() > 0 ? order[at() - 1] : undefined)
	const next = () => (at() >= 0 ? order[at() + 1] : undefined)
	onSettled(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
			if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
				return
			if (event.defaultPrevented) return
			if (event.target instanceof Element && event.target.closest(ARROW_OWNERS))
				return
			const to = event.key === 'ArrowLeft' ? previous() : next()
			if (!to) return
			event.preventDefault()
			navigate(to.href)
		}
		window.addEventListener('keydown', onKeyDown)
		return () => window.removeEventListener('keydown', onKeyDown)
	})
	return (
		<div {...stylex.attrs(s.row)}>
			{props.children}
			<div {...stylex.attrs(s.arrows)}>
				<Arrow to={previous()} direction="previous" />
				<Arrow to={next()} direction="next" />
			</div>
		</div>
	)
}

/** The page's display title, on FF's site-display step for the size setting. */
export function PageTitle(props: { children: JSX.Element }) {
	const { settings } = useContext(SettingsContext)
	return (
		<h1
			{...stylex.attrs(
				pageHeader.title,
				settings().size === 'compact' && pageHeader.titleCompact,
			)}
		>
			{props.children}
		</h1>
	)
}
