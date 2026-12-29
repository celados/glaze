import * as stylex from '@stylexjs/stylex'

import { PreviewRail } from '~/patterns/effects/preview-rail'

const s = stylex.create({
	rail: { height: 280, width: '100%' },
})

const items = [
	{
		id: 'dashboard',
		label: 'Dashboard',
		description: 'Return to your workspace overview and recent activity.',
		href: '#dashboard',
	},
	{
		id: 'components',
		label: 'Components',
		description: 'Browse motion primitives for Solid.',
		href: '#components',
	},
	{
		id: 'blocks',
		label: 'Blocks',
		description: 'Explore composed, product-ready interface blocks.',
		href: '#blocks',
	},
	{
		id: 'playground',
		label: 'Playground',
		description: 'Tune motion values and preview behavior live.',
		href: '#playground',
	},
	{
		id: 'docs',
		label: 'Documentation',
		description: 'Read installation, usage, and API reference notes.',
		href: '#docs',
	},
	{
		id: 'changelog',
		label: 'Changelog',
		description: 'Review newly launched components and improvements.',
		href: '#changelog',
	},
	{
		id: 'sponsors',
		label: 'Sponsors',
		description: 'Support continued development of the open-source library.',
		href: '#sponsors',
	},
	{
		id: 'pro',
		label: 'Pro',
		description: 'Get premium components and lifetime access.',
		href: '#pro',
	},
	{
		id: 'examples',
		label: 'Examples',
		description: 'See components composed in practical interface patterns.',
		href: '#examples',
	},
	{
		id: 'templates',
		label: 'Templates',
		description: 'Start from polished layouts built with the components.',
		href: '#templates',
	},
	{
		id: 'guides',
		label: 'Guides',
		description: 'Learn how to combine motion primitives effectively.',
		href: '#guides',
	},
	{
		id: 'community',
		label: 'Community',
		description: 'Discover what other builders are creating with them.',
		href: '#community',
	},
	{
		id: 'github',
		label: 'GitHub',
		description: 'View the source, report issues, and contribute improvements.',
		href: '#github',
	},
	{
		id: 'about',
		label: 'About',
		description: 'Learn more about the ideas and people behind the library.',
		href: '#about',
	},
]

export default function PreviewRailHorizontal() {
	return (
		<PreviewRail
			items={items}
			orientation="horizontal"
			defaultActiveId="docs"
			styles={s.rail}
		/>
	)
}
