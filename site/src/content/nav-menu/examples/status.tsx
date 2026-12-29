import { NavItem, NavMenu } from '@celados/glaze/nav-menu'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	frame: { width: 240 },
})

export default function NavMenuStatus() {
	return (
		<div {...stylex.props(s.frame)}>
			<NavMenu activeSlug="/docs/tabs" aria-label="Components">
				<NavItem index={0} href="/docs/menu" label="Menu" />
				<NavItem index={1} href="/docs/tabs" label="Tabs" isUpdated />
				<NavItem index={2} href="/docs/tree" label="Tree" isNew />
				<NavItem
					index={3}
					href="/docs/waterfall"
					label="Waterfall"
					isNew
					dotColor="#16a34a"
				/>
			</NavMenu>
		</div>
	)
}
