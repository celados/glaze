import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import {
	IconBookOpen,
	IconComponents,
	IconRocket,
	IconSwatchBook,
} from '../../src/components/icons'
import {
	createNavigationMenuController,
	NavigationMenu,
	NavigationMenuContent,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	NavigationMenuTrigger,
	NavigationMenuViewport,
} from '../../src/components/navigation-menu'
import { size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// NavigationMenu on UI SDK (docs/ui-sdk-migration/components/navigation-menu.md):
// each case is one of UI SDK's documented states with Glaze's look. Links
// point at in-page hashes so a press never leaves the story.

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: size.gap,
		minHeight: 360,
	},
	row: { display: 'flex', alignItems: 'center', gap: size.gap },
	centered: { display: 'flex', justifyContent: 'center', minHeight: 360 },
	// An app's wide panel: four columns at 800px, never past the window.
	wide: {
		gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
		width: 800,
		maxWidth: 'calc(100vw - 32px)',
	},
})

const guides = [
	{ label: 'Introduction', description: 'What Glaze is.', icon: IconBookOpen },
	{ label: 'Installation', description: 'Add it to an app.', icon: IconRocket },
	{ label: 'Theming', description: 'Brands and modes.', icon: IconSwatchBook },
]
const components = [
	'Accordion',
	'Avatar',
	'Popover',
	'Rating',
	'Segmented control',
	'Tabs',
]

/** Two panels of different sizes in one viewport, and a plain link. */
function Menu(props: {
	value?: string | null
	onValueChange?: (value: string | null) => void
	defaultValue?: string
	viewport?: boolean
	disabled?: boolean
	keepMounted?: boolean
	controller?: ReturnType<typeof createNavigationMenuController>
}) {
	return (
		<NavigationMenu
			aria-label="Main"
			value={props.value}
			defaultValue={props.defaultValue}
			onValueChange={(next) => props.onValueChange?.(next)}
			controller={props.controller}
		>
			<NavigationMenuList>
				<NavigationMenuItem value="guides">
					<NavigationMenuTrigger label="Guides" />
					<NavigationMenuContent keepMounted={props.keepMounted}>
						<For each={guides}>
							{(page) => (
								<NavigationMenuLink
									href={`#${page.label.toLowerCase()}`}
									label={page.label}
									description={page.description}
									icon={page.icon}
								/>
							)}
						</For>
					</NavigationMenuContent>
				</NavigationMenuItem>
				<NavigationMenuItem value="components">
					<NavigationMenuTrigger label="Components" disabled={props.disabled} />
					<NavigationMenuContent columns keepMounted={props.keepMounted}>
						<For each={components}>
							{(name) => (
								<NavigationMenuLink
									href={`#${name.toLowerCase().replace(' ', '-')}`}
									label={name}
									icon={IconComponents}
								/>
							)}
						</For>
					</NavigationMenuContent>
				</NavigationMenuItem>
				<NavigationMenuItem value="blog">
					<NavigationMenuLink href="#blog" label="Blog" current />
				</NavigationMenuItem>
			</NavigationMenuList>
			{props.viewport !== false && <NavigationMenuViewport />}
		</NavigationMenu>
	)
}

/** Closed: hover or press a trigger. The open item mirrors into the page. */
export function NavigationMenuDefault() {
	const [value, setValue] = createSignal<string | null>(null)
	return (
		<div {...stylex.props(s.column)}>
			<Readout name="value">{value() ?? 'none'}</Readout>
			<Menu value={value()} onValueChange={(next) => setValue(next)} />
		</div>
	)
}

/** Open at first (`defaultValue`). */
export function NavigationMenuOpen() {
	return (
		<div {...stylex.props(s.column)}>
			<Menu defaultValue="guides" />
		</div>
	)
}

/** Without a viewport: each panel is its own popup. */
export function NavigationMenuNoViewport() {
	return (
		<div {...stylex.props(s.column)}>
			<Menu viewport={false} />
		</div>
	)
}

/** A disabled trigger takes no input. */
export function NavigationMenuDisabledItem() {
	return (
		<div {...stylex.props(s.column)}>
			<Menu disabled />
		</div>
	)
}

/**
 * `keepMounted`: the closed panels stay in the page, hidden (their links in
 * the server HTML); each wires its hover when it first opens.
 */
export function NavigationMenuKeepMounted() {
	return (
		<div {...stylex.props(s.column)}>
			<Menu keepMounted />
		</div>
	)
}

/** Centered in the page: the viewport stays on screen. */
export function NavigationMenuCentered() {
	return (
		<div {...stylex.props(s.centered)}>
			<Menu />
		</div>
	)
}

/** A controller opens a panel from outside. */
export function NavigationMenuController() {
	const menu = createNavigationMenuController()
	const [value, setValue] = createSignal<string | null>(null)
	return (
		<div {...stylex.props(s.column)}>
			<div {...stylex.props(s.row)}>
				<button
					type="button"
					{...button({ variant: 'secondary' })}
					onClick={() => menu.setValue('components')}
				>
					Browse components
				</button>
				<Readout name="value">{value() ?? 'none'}</Readout>
			</div>
			<Menu
				controller={menu}
				value={value()}
				onValueChange={(next) => setValue(next)}
			/>
		</div>
	)
}

/**
 * Current-section mark (`currentSection`): a trigger whose panel holds the
 * current page and a bar link whose sub-route is active, beside an exact-match
 * `current` (`aria-current="page"`) link.
 */
export function NavigationMenuCurrentSection() {
	return (
		<div {...stylex.props(s.column)}>
			<NavigationMenu aria-label="Trigger section">
				<NavigationMenuList>
					<NavigationMenuItem value="guides">
						<NavigationMenuTrigger label="Guides" currentSection />
						<NavigationMenuContent>
							<For each={guides}>
								{(page) => (
									<NavigationMenuLink
										href={`#${page.label.toLowerCase()}`}
										label={page.label}
										description={page.description}
										icon={page.icon}
										current={page.label === 'Installation'}
									/>
								)}
							</For>
						</NavigationMenuContent>
					</NavigationMenuItem>
					<NavigationMenuItem value="components">
						<NavigationMenuTrigger label="Components" />
						<NavigationMenuContent columns>
							<For each={components}>
								{(name) => (
									<NavigationMenuLink
										href={`#${name.toLowerCase().replace(' ', '-')}`}
										label={name}
										icon={IconComponents}
									/>
								)}
							</For>
						</NavigationMenuContent>
					</NavigationMenuItem>
					<NavigationMenuItem value="blog">
						<NavigationMenuLink href="#blog" label="Blog" currentSection />
					</NavigationMenuItem>
					<NavigationMenuItem value="pricing">
						<NavigationMenuLink href="#pricing" label="Pricing" current />
					</NavigationMenuItem>
				</NavigationMenuList>
				<NavigationMenuViewport />
			</NavigationMenu>
			<NavigationMenu aria-label="Vertical section" orientation="vertical">
				<NavigationMenuList>
					<NavigationMenuItem value="guides">
						<NavigationMenuTrigger label="Guides" currentSection />
						<NavigationMenuContent>
							<For each={guides}>
								{(page) => (
									<NavigationMenuLink
										href={`#${page.label.toLowerCase()}`}
										label={page.label}
										description={page.description}
										icon={page.icon}
									/>
								)}
							</For>
						</NavigationMenuContent>
					</NavigationMenuItem>
					<NavigationMenuItem value="blog">
						<NavigationMenuLink href="#blog" label="Blog" currentSection />
					</NavigationMenuItem>
					<NavigationMenuItem value="pricing">
						<NavigationMenuLink
							href="#pricing"
							label="Pricing"
							current
							currentSection
						/>
					</NavigationMenuItem>
				</NavigationMenuList>
				<NavigationMenuViewport />
			</NavigationMenu>
		</div>
	)
}

const catalog = [
	'Accordion',
	'Avatar',
	'Badge',
	'Button',
	'Calendar',
	'Checkbox',
	'Combobox',
	'Dialog',
	'Drawer',
	'Menu',
	'Popover',
	'Tabs',
]

/**
 * A panel wider than Glaze's 560px default: the app's body styles set its
 * width (800px, never past the window) and the panel follows.
 */
export function NavigationMenuWidePanel() {
	return (
		<div {...stylex.props(s.column)}>
			<NavigationMenu aria-label="Main" defaultValue="catalog">
				<NavigationMenuList>
					<NavigationMenuItem value="catalog">
						<NavigationMenuTrigger label="Catalog" />
						<NavigationMenuContent styles={s.wide}>
							<For each={catalog}>
								{(name) => (
									<NavigationMenuLink
										href={`#${name.toLowerCase()}`}
										label={name}
										description="A component."
										icon={IconComponents}
									/>
								)}
							</For>
						</NavigationMenuContent>
					</NavigationMenuItem>
				</NavigationMenuList>
				<NavigationMenuViewport />
			</NavigationMenu>
		</div>
	)
}
