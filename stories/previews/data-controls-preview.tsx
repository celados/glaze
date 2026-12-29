import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import { CommandPalette } from '../../patterns/blocks/command-palette'
import {
	MorphingSearch,
	type MorphingSearchItem,
} from '../../patterns/blocks/morphing-search'
import {
	IconFileText,
	IconHome,
	IconPlus,
	IconSettings,
	IconUser,
	IconBlocks,
	IconBookOpen,
	IconBot,
	IconFolderOpen,
	IconPalette,
} from '../../src/components/icons'
import { dataControlsPreviewStyles as s } from './data-controls-preview.stylex'
import { DemoColumn } from './demo-column'
export function CommandPalettePreview() {
	const [open, setOpen] = createSignal(false)
	return (
		<div data-fixture {...stylex.props(s.command)}>
			<button
				type="button"
				onClick={() => setOpen(true)}
				{...stylex.props(s.open)}
			>
				Open command palette
			</button>
			<p {...stylex.props(s.help)}>
				Press <kbd {...stylex.props(s.kbd)}>⌘ J</kbd> (or{' '}
				<kbd {...stylex.props(s.kbd)}>Ctrl J</kbd>) to open.
			</p>
			<CommandPalette
				open={open()}
				onOpenChange={setOpen}
				shortcut="mod+j"
				items={[
					{
						id: 'home',
						label: 'Go to Home',
						group: 'Navigation',
						icon: IconHome,
						hint: 'G H',
						onSelect: () => {},
					},
					{
						id: 'profile',
						label: 'Open profile',
						group: 'Navigation',
						icon: IconUser,
						hint: 'G P',
						onSelect: () => {},
					},
					{
						id: 'settings',
						label: 'Settings',
						group: 'Navigation',
						icon: IconSettings,
						onSelect: () => {},
					},
					{
						id: 'new-doc',
						label: 'Create document',
						group: 'Actions',
						icon: IconFileText,
						hint: '⌘ N',
						onSelect: () => {},
					},
					{
						id: 'new-project',
						label: 'New project',
						group: 'Actions',
						icon: IconPlus,
						hint: '⌘ ⇧ N',
						onSelect: () => {},
					},
				]}
			/>
		</div>
	)
}
const SEARCH_ITEMS: MorphingSearchItem[] = [
	{
		id: 'project-folder',
		title: 'Project Folder',
		description: 'Block · Files and previews',
		keywords: ['files', 'overlay'],
		icon: IconFolderOpen,
	},
	{
		id: 'motion-components',
		title: 'Motion components',
		description: 'Collection · Interaction primitives',
		keywords: ['animation', 'components'],
		icon: IconBlocks,
	},
	{
		id: 'agent-interfaces',
		title: 'Agent interfaces',
		description: 'Collection · AI building blocks',
		keywords: ['ai', 'chat'],
		icon: IconBot,
	},
	{
		id: 'installation',
		title: 'Installation guide',
		description: 'Documentation · Add your first component',
		keywords: ['setup', 'shadcn'],
		icon: IconBookOpen,
	},
	{
		id: 'design-tokens',
		title: 'Design tokens',
		description: 'Documentation · Color, type, and motion',
		keywords: ['theme', 'styles'],
		icon: IconPalette,
	},
]
export function MorphingSearchPreview() {
	return (
		<div data-fixture {...stylex.props(s.search)}>
			<DemoColumn>
				<MorphingSearch items={SEARCH_ITEMS} placeholder="Find components" />
			</DemoColumn>
			<MorphingSearch
				items={SEARCH_ITEMS}
				placeholder="Find components"
				shortcut=""
				iconOnly
			/>
		</div>
	)
}
