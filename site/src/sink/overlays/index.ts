import type { TileGroup } from '../types'

import Assignee from './assignee'
import BranchRename from './branch'
import BuildLog from './build-log'
import DeleteProject from './delete'
import Deploys from './deploys'
import FileTree from './file-tree'
import Inbox from './inbox'
import Invite from './invite'
import LineComments from './line-comments'
import Mention from './mention'
import Editor from './menubar'
import Palette from './palette'
import Presence from './presence'
import QuickKeys from './quick-keys'
import Region from './region'
import DiffToolbar from './review'
import Schedule from './schedule'
import Sidebar from './sidebar'
import Tokens from './tokens'

export default {
	group: 'overlays',
	tiles: [
		{
			id: 'overlays-palette',
			title: 'Jump anywhere.',
			blurb: 'Search commands, then drill into pages.',
			size: 'large',
			uses: ['Command', 'CommandPage', 'createCommandController'],
			Demo: Palette,
		},
		{
			id: 'overlays-invite',
			title: 'Bring people in.',
			blurb: 'A dialog that waits while it sends.',
			tone: 'paper',
			uses: ['Dialog'],
			Demo: Invite,
		},
		{
			id: 'overlays-delete',
			title: 'Think twice.',
			blurb: 'Confirm before anything gets deleted.',
			uses: ['AlertDialog'],
			Demo: DeleteProject,
		},
		{
			id: 'overlays-tokens',
			title: 'Ask, then await.',
			blurb: 'One confirm call answers every row.',
			tone: 'paper',
			uses: ['AlertDialog', 'createConfirm'],
			Demo: Tokens,
		},
		{
			id: 'overlays-region',
			title: 'Open from code.',
			blurb: 'Await the region someone picks.',
			tone: 'sky',
			uses: ['Dialog', 'createDialogController'],
			Demo: Region,
		},
		{
			id: 'overlays-build-log',
			title: 'Pull up the log.',
			blurb: 'Drag the sheet between two heights.',
			tone: 'ink',
			uses: ['Drawer'],
			Demo: BuildLog,
		},
		{
			id: 'overlays-schedule',
			title: 'Pick a time.',
			blurb: 'A small form that points at its button.',
			uses: ['Popover', 'PopoverArrow'],
			Demo: Schedule,
		},
		{
			id: 'overlays-review',
			title: 'Review by keyboard.',
			blurb: 'Tooltips teach the keys that work.',
			tone: 'blueprint',
			uses: ['Tooltip', 'useShortcut'],
			Demo: DiffToolbar,
		},
		{
			id: 'overlays-quick-keys',
			title: 'Keys for your machine.',
			blurb: '⌘ on a Mac, Ctrl everywhere else.',
			tone: 'signal',
			uses: ['useShortcut', 'useShortcutHint'],
			Demo: QuickKeys,
		},
		{
			id: 'overlays-mention',
			title: 'Know who’s who.',
			blurb: 'Pause on a mention to meet them.',
			uses: ['HoverCard'],
			Demo: Mention,
		},
		{
			id: 'overlays-deploys',
			title: 'Every row, its actions.',
			blurb: 'Menus with submenus, named by tooltips.',
			size: 'wide',
			uses: ['Menu', 'Tooltip'],
			Demo: Deploys,
		},
		{
			id: 'overlays-file-tree',
			title: 'Right-click works.',
			blurb: 'A context menu that knows the file.',
			tone: 'paper',
			uses: ['Menu'],
			Demo: FileTree,
		},
		{
			id: 'overlays-branch',
			title: 'Menu, then dialog.',
			blurb: 'Rename opens a dialog from the menu.',
			tone: 'sage',
			uses: ['Dialog', 'Menu', 'createDialogController'],
			Demo: BranchRename,
		},
		{
			id: 'overlays-menubar',
			title: 'A real menu bar.',
			blurb: 'Arrow across menus, toggle the view.',
			size: 'wide',
			tone: 'paper',
			uses: ['Menu', 'Menubar'],
			Demo: Editor,
		},
		{
			id: 'overlays-sidebar',
			title: 'Navigate the workspace.',
			blurb: 'Sections open panels beside the sidebar.',
			size: 'tall',
			uses: ['NavigationMenu', 'NavigationMenuTrigger'],
			Demo: Sidebar,
		},
		{
			id: 'overlays-inbox',
			title: 'Undo anything.',
			blurb: 'Archived notices stack up with Undo.',
			tone: 'butter',
			uses: ['Toast', 'createToaster'],
			Demo: Inbox,
		},
		{
			id: 'overlays-presence',
			title: 'Roll your own.',
			blurb: 'A status popup from core popup parts.',
			uses: [
				'definePrimitive',
				'createPopup',
				'popoverPreset',
				'popupClose',
				'popupContent',
				'popupState',
				'popupTrigger',
			],
			Demo: Presence,
		},
		{
			id: 'overlays-line-comments',
			title: 'Pin it to a line.',
			blurb: 'Placed and dismissed without a component.',
			tone: 'paper',
			uses: ['bindLayer', 'position'],
			Demo: LineComments,
		},
		{
			id: 'overlays-assignee',
			title: 'Assign in a keystroke.',
			blurb: 'Type a name, press Enter.',
			tone: 'ink',
			uses: ['Command', 'Popover'],
			Demo: Assignee,
		},
	],
} satisfies TileGroup
