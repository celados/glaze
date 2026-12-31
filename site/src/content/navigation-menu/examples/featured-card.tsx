import { IconBookOpen, IconRocket, IconSwatchBook } from '@celados/glaze/icons'
import {
	NavigationMenu,
	NavigationMenuContent,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	NavigationMenuTrigger,
	NavigationMenuViewport,
} from '@celados/glaze/navigation-menu'
import { navigationMenuStyle } from '@celados/glaze/stylex/navigation-menu'
import { colors, font, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { NavigationMenuLink as PrimitiveNavigationMenuLink } from '@ui-sdk/solid/navigation-menu'
import { For } from 'solid-js'

const s = stylex.create({
	panel: {
		gridTemplateColumns: {
			default: '200px 1fr',
			'@media (max-width: 560px)': '1fr',
		},
		columnGap: size.gap,
		rowGap: 2,
		width: 520,
		maxWidth: 'calc(100vw - 64px)',
	},
	featuredCard: {
		gridRow: { default: '1 / span 3', '@media (max-width: 560px)': 'auto' },
		display: 'flex',
		flexDirection: 'column',
		justifyContent: 'flex-end',
		alignItems: 'flex-start',
		rowGap: 6,
		minHeight: 168,
		paddingBlock: size.px,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
	},
	badge: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 6,
		marginBottom: 'auto',
		color: colors.mutedForeground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
	},
	featuredTitle: {
		fontVariationSettings: font.semibold,
	},
})

const guides = [
	{
		href: '/docs',
		label: 'Introduction',
		description: 'What Glaze is.',
		icon: IconBookOpen,
	},
	{
		href: '/docs/switch',
		label: 'First component',
		description: 'A page to start from.',
		icon: IconRocket,
	},
	{
		href: '/docs/credits',
		label: 'Credits',
		description: 'Where the design comes from.',
		icon: IconSwatchBook,
	},
]

export default function NavigationMenuFeaturedCard() {
	const n = navigationMenuStyle()
	return (
		<NavigationMenu aria-label="Main">
			<NavigationMenuList>
				<NavigationMenuItem value="guides">
					<NavigationMenuTrigger label="Guides" />
					<NavigationMenuContent styles={s.panel}>
						<PrimitiveNavigationMenuLink
							href="/docs/credits#fluid-functionalism"
							{...n.link(s.featuredCard)}
						>
							<span {...stylex.props(s.badge)}>
								<IconSwatchBook aria-hidden="true" {...n.glyph()} />
								Featured
							</span>
							<span {...n.linkLabel(s.featuredTitle)}>Fluid Functionalism</span>
							<span {...n.linkDescription()}>
								Tokens, StyleX recipes, and UI SDK primitives composed into one
								design system.
							</span>
						</PrimitiveNavigationMenuLink>
						<For each={guides}>
							{(page) => (
								<NavigationMenuLink
									href={page.href}
									label={page.label}
									description={page.description}
									icon={page.icon}
								/>
							)}
						</For>
					</NavigationMenuContent>
				</NavigationMenuItem>
				<NavigationMenuItem value="storybook">
					<NavigationMenuLink href="/storybook/" label="Storybook" />
				</NavigationMenuItem>
			</NavigationMenuList>
			<NavigationMenuViewport />
		</NavigationMenu>
	)
}
