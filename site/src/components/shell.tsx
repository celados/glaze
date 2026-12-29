import type { JSX } from '@solidjs/web'

import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { ToastRegion } from '@celados/glaze/toast'
import { useIsRouting } from '@solidjs/router'
import * as stylex from '@stylexjs/stylex'

import { scrollFade } from '../styles/scroll-fade'
import { MobileNav } from './mobile-nav'
import { RailNav } from './rail-nav'
import { Search, SearchProvider } from './search'
import { Credit, SettingsPanel } from './settings-panel'
import { SettingsShortcuts } from './settings-shortcuts'

// FF's frame at xl: a 256px rail 8px off the left edge, the page, a 256px
// panel 16px off the right one. Under 1280px both rails leave for the bar
// floating at the bottom, as on FF.
const RAIL = 264
const PANEL = 272
const xl = '@media (min-width: 1280px)'

const s = stylex.create({
	frame: {
		display: 'grid',
		gridTemplateColumns: {
			default: 'minmax(0, 1fr)',
			[xl]: `${RAIL}px minmax(0, 1fr) ${PANEL}px`,
		},
		minHeight: '100dvh',
	},
	// FF's sidebar: 256px, 8px off the left edge.
	rail: {
		display: { default: 'none', [xl]: 'block' },
		position: 'sticky',
		top: 0,
		width: 256,
		height: '100dvh',
		marginLeft: 8,
	},
	scroll: { height: '100%' },
	// SidebarContent's 8px above and below the groups.
	railContent: { paddingBlock: 8 },
	search: { padding: 8 },
	// Under 1280px, room under the last line of a page for the floating bar.
	main: { minWidth: 0, paddingBottom: { default: 80, [xl]: 0 } },
	// A navigation holds the old page until the next one is ready (a lazy route
	// chunk, its examples): the page says so instead of leaving the click dead.
	// The dim waits 150ms, so a fast navigation never flickers.
	page: { transition: 'opacity 120ms ease-out' },
	busy: { opacity: 0.6, transition: 'opacity 200ms ease-out 150ms' },
	// FF's right panel: 16px off the top and the right, as tall as its
	// content. It is 264px wide with 4px given back on the left (the clip sits
	// 4px out, so focus rings on the controls are not cut off).
	panel: {
		display: { default: 'none', [xl]: 'block' },
		position: 'sticky',
		top: 16,
		alignSelf: 'start',
		width: 264,
		marginTop: 16,
		marginLeft: -4,
		marginRight: 12,
	},
	// Taller than the screen, it scrolls; the 48px left under it hold the credit.
	panelViewport: { maxHeight: 'calc(100svh - 2rem - 48px)' },
	panelContent: { paddingInline: 4 },
	// No card: the settings are a group like the rail's.
	settings: { contain: 'inline-size' },
	// The credit, pinned to the bottom-right corner in the panel's column.
	credit: {
		display: { default: 'none', [xl]: 'flex' },
		position: 'fixed',
		right: 16,
		bottom: 16,
		width: 256,
		height: 32,
	},
})

/**
 * The site frame (FF's SidebarLayout): from 1280px the page rail, the page and
 * the settings panel; under it the page alone with a bar floating at its
 * bottom: the page you are on, every other page and their search, and the
 * settings (mobile-nav.tsx).
 */
export function Shell(props: { children?: JSX.Element }) {
	const routing = useIsRouting()
	return (
		<SearchProvider>
			<div {...stylex.props(s.frame)}>
				<aside {...stylex.props(s.rail)}>
					<ScrollArea styles={[s.scroll, scrollFade.y]}>
						<ScrollAreaViewport>
							<ScrollAreaContent styles={s.railContent}>
								<div {...stylex.props(s.search)}>
									<Search shortcut />
								</div>
								<RailNav />
							</ScrollAreaContent>
						</ScrollAreaViewport>
						<ScrollAreaScrollbar />
					</ScrollArea>
				</aside>
				<main {...stylex.props(s.main)}>
					<div
						aria-busy={routing() ? 'true' : undefined}
						{...stylex.props(s.page, routing() && s.busy)}
					>
						{props.children}
					</div>
				</main>
				<div {...stylex.props(s.panel)}>
					<ScrollArea>
						<ScrollAreaViewport styles={[s.panelViewport, scrollFade.y]}>
							<ScrollAreaContent styles={s.panelContent}>
								<aside aria-label="Settings" {...stylex.props(s.settings)}>
									<SettingsPanel />
								</aside>
								{/* A page's playground parks its controls here (playground.tsx). */}
								<div data-playground-rail="" />
							</ScrollAreaContent>
						</ScrollAreaViewport>
						<ScrollAreaScrollbar />
					</ScrollArea>
					<Credit styles={s.credit} />
				</div>
				<MobileNav />
				<SettingsShortcuts />
				{/* The site's one toast region: `toast()` from any page lands here. */}
				<ToastRegion />
			</div>
		</SearchProvider>
	)
}
