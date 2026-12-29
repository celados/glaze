import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import {
	IconBookOpen,
	IconComponents,
	IconSettings,
} from '../../src/components/icons'
import { motion } from '../../src/components/motion'
import { attachFluidHover } from '../../src/motion/fluid/fluid-hover'
import { size } from '../../src/styles/tokens.stylex'
import { navLinks } from '../../src/stylex/nav-links'
import { Readout } from './input-story'

// Underline nav links (`stylex/nav-links`) on the app's own `<nav>` and `<a>`
// elements: navigation with `aria-current="page"`, not tabs.

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: size.gap,
		maxWidth: 480,
	},
	verticalBox: { width: 200 },
	narrowBox: { width: 240 },
})

const pages = [
	{ id: 'overview', label: 'Overview', href: '#overview', icon: IconBookOpen },
	{ id: 'pages', label: 'Pages', href: '#pages', icon: IconComponents },
	{ id: 'settings', label: 'Settings', href: '#settings', icon: IconSettings },
]

/** Plain `<a>` links with `aria-current="page"` and the sliding hover pill. */
export function NavLinksDefault() {
	const [current, setCurrent] = createSignal('overview')
	const n = navLinks()
	return (
		<div {...stylex.attrs(s.column)}>
			<Readout name="current">{current()}</Readout>
			<nav
				aria-label="Pages"
				{...n.list()}
				ref={motion((el) =>
					attachFluidHover(el, {
						rows: 'a',
						axis: 'x',
						highlight: n.highlight(),
						isItemDisabled: (a) => a.getAttribute('aria-current') === 'page',
						isItemBarrier: (a) => a.getAttribute('aria-current') === 'page',
					}),
				)}
			>
				<For each={pages}>
					{(page) => (
						<a
							href={page.href}
							aria-current={current() === page.id ? 'page' : undefined}
							{...n.link()}
							onClick={(event) => {
								event.preventDefault()
								setCurrent(page.id)
							}}
						>
							{page.label}
						</a>
					)}
				</For>
			</nav>
		</div>
	)
}

/** Links with leading glyphs, zero-shift label stacks and a disabled link. */
export function NavLinksWithIcons() {
	const [current, setCurrent] = createSignal('pages')
	const n = navLinks()
	return (
		<div {...stylex.attrs(s.column)}>
			<nav
				aria-label="Workspace sections"
				{...n.list()}
				ref={motion((el) =>
					attachFluidHover(el, {
						rows: 'a:not([aria-disabled="true"])',
						axis: 'x',
						highlight: n.highlight(),
						isItemDisabled: (a) => a.getAttribute('aria-current') === 'page',
					}),
				)}
			>
				<For each={pages}>
					{(page) => {
						const Icon = page.icon
						return (
							<a
								href={page.href}
								aria-current={current() === page.id ? 'page' : undefined}
								{...n.link()}
								onClick={(event) => {
									event.preventDefault()
									setCurrent(page.id)
								}}
							>
								<span aria-hidden="true" {...n.icon()}>
									<Icon {...n.glyph()} />
								</span>
								<span {...n.label()}>
									<span aria-hidden="true" {...n.labelReserve()}>
										{page.label}
									</span>
									<span {...n.labelText()}>{page.label}</span>
								</span>
							</a>
						)
					}}
				</For>
				<a
					href="#billing"
					aria-disabled="true"
					tabindex={-1}
					{...n.link()}
					onClick={(event) => event.preventDefault()}
				>
					Billing
				</a>
			</nav>
		</div>
	)
}

/** Vertical orientation: hairline and active bar on the inline-start edge. */
export function NavLinksVertical() {
	const [current, setCurrent] = createSignal('overview')
	const n = navLinks({ orientation: 'vertical' })
	return (
		<div {...stylex.attrs(s.verticalBox)}>
			<nav
				aria-label="Sidebar pages"
				{...n.list()}
				ref={motion((el) =>
					attachFluidHover(el, {
						rows: 'a',
						axis: 'y',
						highlight: n.highlight(),
						isItemDisabled: (a) => a.getAttribute('aria-current') === 'page',
					}),
				)}
			>
				<For each={pages}>
					{(page) => (
						<a
							href={page.href}
							aria-current={current() === page.id ? 'page' : undefined}
							{...n.link()}
							onClick={(event) => {
								event.preventDefault()
								setCurrent(page.id)
							}}
						>
							{page.label}
						</a>
					)}
				</For>
			</nav>
		</div>
	)
}

const manyPages = [
	{ id: 'overview', label: 'Overview', href: '#overview' },
	{ id: 'deployments', label: 'Deployments', href: '#deployments' },
	{ id: 'analytics', label: 'Analytics', href: '#analytics' },
	{ id: 'domains', label: 'Domains', href: '#domains' },
	{ id: 'settings', label: 'Settings', href: '#settings' },
]

/** Narrow horizontal strip: overflows sideways with a scroll-driven edge fade. */
export function NavLinksOverflow() {
	const [current, setCurrent] = createSignal('overview')
	const n = navLinks()
	return (
		<div {...stylex.attrs(s.narrowBox)}>
			<nav
				aria-label="Narrow pages"
				{...n.list()}
				ref={motion((el) =>
					attachFluidHover(el, {
						rows: 'a',
						axis: 'x',
						highlight: n.highlight(),
						isItemDisabled: (a) => a.getAttribute('aria-current') === 'page',
						isItemBarrier: (a) => a.getAttribute('aria-current') === 'page',
					}),
				)}
			>
				<For each={manyPages}>
					{(page) => (
						<a
							href={page.href}
							aria-current={current() === page.id ? 'page' : undefined}
							{...n.link()}
							onClick={(event) => {
								event.preventDefault()
								setCurrent(page.id)
							}}
						>
							{page.label}
						</a>
					)}
				</For>
			</nav>
		</div>
	)
}
