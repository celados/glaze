import type { JSX } from '@solidjs/web'

import { dynamic } from '@solidjs/web'
import { createContext, createSignal, omit, Show, useContext } from 'solid-js'

import type { IconComponent } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'

import { attachFluidNavMenu } from '../motion/fluid/nav-menu'
import { mergeStyle } from '../stylex/compose'
import { navMenuStyle } from '../stylex/nav-menu'
import { motion } from './motion'

type NavMenuState = {
	/** The link under the highlight (hover or keyboard focus). */
	activeIndex: () => number | null
	activeSlug: () => string | null
}
const NavMenuContext = createContext<NavMenuState>({
	activeIndex: () => null,
	activeSlug: () => null,
})

type NavMenuOwn = {
	/** The current route: the link whose `href` equals it is the active one. */
	activeSlug: string | null
	class?: string
	/** StyleX overrides on the `<nav>`, composed after Glaze's. */
	styles?: StyleArg
	children?: JSX.Element
}

/** Native attributes and handlers land on the `<nav>` element. */
export type NavMenuProps = Omit<
	JSX.HTMLAttributes<HTMLElement>,
	keyof NavMenuOwn | 'ref'
> &
	NavMenuOwn

/**
 * Fluid Functionalism NavMenu: a flat list of links on one fluid hover scope.
 * The highlight glides to the nearest link (fading in at the active route on a
 * fresh pass), the active route keeps a spring background and the keyboard
 * moves a ring between links with the arrow keys, Home and End.
 */
export function NavMenu(props: NavMenuProps) {
	const native = omit(props, 'activeSlug', 'class', 'styles', 'children')
	const [activeIndex, setActiveIndex] = createSignal<number | null>(null)
	const look = navMenuStyle()
	const attach = motion((nav: HTMLElement) =>
		attachFluidNavMenu(nav, {
			highlight: look.highlight(),
			active: look.active(),
			ring: look.ring(),
			onActiveChange: setActiveIndex,
		}),
	)
	const attrs = () => look.nav(props.styles)
	return (
		<NavMenuContext value={{ activeIndex, activeSlug: () => props.activeSlug }}>
			<nav
				{...native}
				ref={attach}
				{...attrs()}
				class={[attrs().class, props.class]}
				style={mergeStyle(attrs().style, props.style)}
			>
				{props.children}
			</nav>
		</NavMenuContext>
	)
}

export type NavItemProps = Omit<
	JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
	'children' | 'class' | 'style' | 'href'
> & {
	label: string
	href: string
	/** The link's position in the menu: hover, focus and arrow order. */
	index: number
	icon?: IconComponent
	isNew?: boolean
	isUpdated?: boolean
	/** CSS color of the status dot of a `isNew` item. Defaults to blue. */
	dotColor?: string
	class?: string
	/** StyleX overrides on the link, composed after Glaze's. */
	styles?: StyleArg
}

/** A link of a NavMenu. */
export function NavItem(props: NavItemProps) {
	const menu = useContext(NavMenuContext)
	const rest = omit(
		props,
		'label',
		'href',
		'index',
		'icon',
		'isNew',
		'isUpdated',
		'dotColor',
		'class',
		'styles',
	)
	// Members, not same-scope arrows: StyleX inlines the latter at build time.
	const view = {
		get route() {
			return menu.activeSlug() === props.href
		},
		get lit() {
			return (
				menu.activeSlug() === props.href || menu.activeIndex() === props.index
			)
		},
	}
	const parts = () =>
		navMenuStyle({
			lit: view.lit,
			current: view.route,
			dotColor: props.isUpdated ? undefined : props.dotColor,
		})
	const attrs = () => parts().item(props.styles)
	const Icon = dynamic(() => props.icon)
	return (
		<a
			{...rest}
			href={props.href}
			data-nav-index={props.index}
			// The menu owns the roving tab stop.
			tabindex={-1}
			// The menu's motion reads the route from it.
			aria-current={view.route ? 'page' : undefined}
			{...attrs()}
			class={[attrs().class, props.class]}
		>
			<Show when={props.icon}>
				<Icon strokeWidth={view.lit ? 2 : 1.5} {...parts().icon()} />
			</Show>
			{/* Both stacked spans carry the text-box trim so the invisible bold sizer
			    and the visible label keep identical boxes. */}
			<span {...parts().labelBox()}>
				<span aria-hidden="true" {...parts().ghost()}>
					{props.label}
				</span>
				<span {...parts().label()}>
					{props.label}
					<Show when={props.isUpdated || props.isNew}>
						<span {...parts().dot()} />
					</Show>
				</span>
			</span>
		</a>
	)
}
