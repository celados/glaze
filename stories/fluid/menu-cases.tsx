import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import type { IconComponentProps } from '../../src/primitives/icon'

import {
	IconChevronDown,
	IconCopy,
	IconLink,
	IconPencil,
	IconPlus,
	IconShare,
	IconTrash,
} from '../../src/components/icons'
import {
	createMenuController,
	Menu,
	MenuCheckboxItem,
	MenuContent,
	MenuContextTrigger,
	MenuGroup,
	MenuGroupLabel,
	MenuItem,
	MenuRadioGroup,
	MenuRadioItem,
	MenuSeparator,
	MenuSub,
	MenuSubContent,
	MenuSubTrigger,
	MenuTrigger,
	type MenuData,
} from '../../src/components/menu'
import { colors, shape, size } from '../../src/styles/tokens.stylex'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Review states of the UI SDK Menu (docs/ui-sdk-migration/components/menu.md):
// the dropdown and the context menu. The e2e is tests/storybook/menu.spec.ts
// and tests/conformance/menu.contract.ts.

const styles = stylex.create({
	stage: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
	switcher: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		width: 220,
		padding: 6,
		borderWidth: 0,
		borderRadius: shape.menuItem,
		backgroundColor: 'transparent',
		color: colors.foreground,
		fontFamily: 'inherit',
		fontSize: size.text,
		cursor: 'pointer',
	},
	switcherName: { flexGrow: 1, textAlign: 'start' },
	tile: {
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		flexShrink: 0,
		width: 20,
		height: 20,
		borderRadius: shape.menuItem,
		backgroundColor: colors.foreground,
		color: colors.background,
		fontSize: 10,
		fontWeight: 600,
	},
	area: {
		display: 'grid',
		placeItems: 'center',
		width: 320,
		height: 160,
		borderWidth: 1,
		borderStyle: 'dashed',
		borderColor: colors.border,
		borderRadius: 12,
		color: colors.mutedForeground,
	},
	widePopup: { width: 240 },
	narrowPopup: { width: 170 },
})

function Trigger(props: { label: string }) {
	return (
		<MenuTrigger
			render={(trigger) => (
				<button {...trigger} {...button({ variant: 'secondary' })}>
					{props.label}
				</button>
			)}
		/>
	)
}

function Output(props: { value: string }) {
	return (
		<Readout name="picked" label="Picked">
			{props.value}
		</Readout>
	)
}

/** Actions with glyphs, shortcuts and a destructive row; `onAction` reports. */
export function MenuBasic() {
	const [picked, setPicked] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Menu onAction={(value) => setPicked(value)}>
				<Trigger label="Actions" />
				<MenuContent>
					<MenuItem
						value="rename"
						label="Rename"
						icon={IconPencil}
						shortcut="mod+r"
					/>
					<MenuItem
						value="duplicate"
						label="Duplicate"
						icon={IconCopy}
						shortcut="mod+d"
					/>
					<MenuItem value="share" label="Share" icon={IconShare} disabled />
					<MenuSeparator />
					<MenuItem
						value="delete"
						label="Delete"
						icon={IconTrash}
						destructive
					/>
				</MenuContent>
			</Menu>
			<Output value={picked()} />
		</div>
	)
}

/** A description under the label describes the row. */
export function MenuDescriptions() {
	const [picked, setPicked] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Menu onAction={(value) => setPicked(value)}>
				<Trigger label="Status" />
				<MenuContent>
					<MenuItem
						value="online"
						label="Online"
						description="Others see you as available"
					/>
					<MenuItem
						value="busy"
						label="Do not disturb"
						description="Notifications are muted"
					/>
				</MenuContent>
			</Menu>
			<Output value={picked()} />
		</div>
	)
}

/** Checkbox rows toggle in place; radio rows pick one. Both keep it open. */
export function MenuCheckboxAndRadio() {
	const [toolbar, setToolbar] = createSignal(true)
	const [sort, setSort] = createSignal('name')
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Menu>
				<Trigger label="View" />
				<MenuContent>
					<MenuCheckboxItem
						value="toolbar"
						label="Toolbar"
						shortcut="mod+shift+t"
						checked={toolbar()}
						onCheckedChange={setToolbar}
					/>
					<MenuCheckboxItem value="status" label="Status bar" />
					<MenuSeparator />
					<MenuGroup>
						<MenuGroupLabel>Sort by</MenuGroupLabel>
						<MenuRadioGroup value={sort()} onValueChange={setSort}>
							<MenuRadioItem value="name" label="Name" shortcut="mod+1" />
							<MenuRadioItem value="date" label="Date modified" />
						</MenuRadioGroup>
					</MenuGroup>
				</MenuContent>
			</Menu>
			<Output value={`toolbar ${toolbar() ? 'on' : 'off'}, sort ${sort()}`} />
		</div>
	)
}

/** A letter tile for a row's icon slot: 20px, centered on the glyph axis. */
const tile = (letter: string) =>
	function Tile(props: IconComponentProps) {
		return (
			<span
				{...stylex.attrs(styles.tile)}
				class={props.class}
				aria-hidden="true"
			>
				{letter}
			</span>
		)
	}

/**
 * FF's workspace switcher: a row as the trigger, a radio group of workspaces
 * with a tile leading each row (the chosen one filled, a tick at its end), and
 * an action row after them that runs a callback and keeps the value.
 */
export function MenuWorkspaceSwitcher() {
	const [workspace, setWorkspace] = createSignal('acme')
	const [created, setCreated] = createSignal(0)
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Menu onAction={(value) => value === 'new' && setCreated((n) => n + 1)}>
				<MenuTrigger
					render={(trigger) => (
						<button {...trigger} {...stylex.attrs(styles.switcher)}>
							<span {...stylex.attrs(styles.tile)}>A</span>
							<span {...stylex.attrs(styles.switcherName)}>Acme Inc</span>
							<IconChevronDown size={16} />
						</button>
					)}
				/>
				<MenuContent>
					<MenuRadioGroup value={workspace()} onValueChange={setWorkspace}>
						<MenuRadioItem value="acme" label="Acme Inc" icon={tile('A')} />
						<MenuRadioItem value="fluid" label="Fluid Labs" icon={tile('F')} />
						<MenuRadioItem value="personal" label="Personal" icon={tile('P')} />
					</MenuRadioGroup>
					<MenuItem value="new" label="New workspace" icon={IconPlus} />
				</MenuContent>
			</Menu>
			<Output value={`${workspace()}, created ${created()}`} />
		</div>
	)
}

/** Submenus open on hover intent or the arrow key, and nest. */
export function MenuSubmenus() {
	const [picked, setPicked] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Menu onAction={(value) => setPicked(value)}>
				<Trigger label="File" />
				<MenuContent>
					<MenuItem value="new" label="New file" />
					<MenuSub>
						<MenuSubTrigger label="Share" icon={IconShare} />
						<MenuSubContent>
							<MenuItem value="copy-link" label="Copy link" icon={IconLink} />
							<MenuSub>
								<MenuSubTrigger label="Send to" />
								<MenuSubContent>
									<MenuItem value="mail" label="Mail" />
									<MenuItem value="messages" label="Messages" />
								</MenuSubContent>
							</MenuSub>
						</MenuSubContent>
					</MenuSub>
					<MenuItem value="print" label="Print…" />
				</MenuContent>
			</Menu>
			<Output value={picked()} />
		</div>
	)
}

/** Link rows: anchors with menu semantics; Enter follows them. */
export function MenuLinks() {
	return (
		<Menu>
			<Trigger label="Help" />
			<MenuContent>
				<MenuItem
					label="Documentation"
					render={(item) => <a {...item} href="#docs" />}
				/>
				<MenuItem
					label="Changelog"
					render={(item) => <a {...item} href="#changelog" />}
				/>
			</MenuContent>
		</Menu>
	)
}

/** `closeOnSelect={false}`: the row runs and the menu stays open. */
export function MenuStaysOpen() {
	const [zoom, setZoom] = createSignal(100)
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Menu>
				<Trigger label="Zoom" />
				<MenuContent>
					<MenuItem
						label="Zoom in"
						closeOnSelect={false}
						onSelect={() => setZoom(zoom() + 10)}
					/>
					<MenuItem
						label="Zoom out"
						closeOnSelect={false}
						onSelect={() => setZoom(zoom() - 10)}
					/>
				</MenuContent>
			</Menu>
			<Output value={`${zoom()}%`} />
		</div>
	)
}

/**
 * A context menu on an area: a right-click, a long press, or Shift+F10 on the
 * focused area opens it at the pointer.
 */
export function MenuContext() {
	const [picked, setPicked] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Menu onAction={(value) => setPicked(value)}>
				<MenuContextTrigger
					tabindex={0}
					aria-label="Canvas"
					{...stylex.attrs(styles.area)}
				>
					Right-click here
				</MenuContextTrigger>
				<MenuContent>
					<MenuItem value="back" label="Back" />
					<MenuItem value="forward" label="Forward" disabled />
					<MenuItem value="reload" label="Reload" />
				</MenuContent>
			</Menu>
			<Output value={picked()} />
		</div>
	)
}

const fileMenu: MenuData = [
	{ value: 'open', label: 'Open…', shortcut: 'mod+o' },
	{ type: 'separator' },
	{
		type: 'checkbox',
		value: 'toolbar',
		label: 'Toolbar',
		defaultChecked: true,
	},
	{
		type: 'radio-group',
		name: 'sort',
		label: 'Sort by',
		defaultValue: 'name',
		items: [
			{ value: 'name', label: 'Name' },
			{ value: 'date', label: 'Date modified' },
		],
	},
	{ type: 'submenu', label: 'Share', items: ['Copy link', 'Email'] },
]

/** `items` (UI SDK's `MenuData`): the same rows from data. */
export function MenuFromData() {
	const [picked, setPicked] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Menu items={fileMenu} onAction={(value) => setPicked(value)}>
				<Trigger label="Data" />
				<MenuContent />
			</Menu>
			<Output value={picked()} />
		</div>
	)
}

type Row = { id: number; name: string }
const rows: Row[] = [
	{ id: 1, name: 'Launch plan' },
	{ id: 2, name: 'Budget' },
]

/**
 * `createMenuController()`: one menu for every row; each trigger passes its row
 * as the `payload`, which the rows read.
 */
export function MenuController() {
	const menu = createMenuController<Row>()
	const [picked, setPicked] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.stage)}>
			<For each={rows}>
				{(row) => (
					<MenuTrigger
						controller={menu}
						payload={row}
						render={(trigger) => (
							<button {...trigger} {...button({ variant: 'secondary' })}>
								{row.name} options
							</button>
						)}
					/>
				)}
			</For>
			<Menu
				controller={menu}
				onAction={(value) =>
					setPicked(`${value} ${menu.getPayload()?.name ?? ''}`)
				}
			>
				<MenuContent<Row>>
					<MenuItem value="rename" label="Rename" />
					<MenuItem value="delete" label="Delete" destructive />
				</MenuContent>
			</Menu>
			<Output value={picked()} />
		</div>
	)
}

/**
 * End-aligned `hint` on menu rows: sits on the label's line, truncates when
 * long, and hides under 3ch in a narrow popup without crowding the label.
 */
export function MenuHints() {
	const [picked, setPicked] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Menu onAction={(value) => setPicked(value)}>
				<Trigger label="Workspace" />
				<MenuContent styles={styles.widePopup}>
					<MenuItem value="plan" label="Plan" hint="Free" />
					<MenuItem
						value="region"
						label="Region"
						hint="Europe (Frankfurt) — primary cluster"
					/>
					<MenuItem value="export" label="Export" hint="CSV" shortcut="mod+e" />
					<MenuSeparator />
					<MenuCheckboxItem
						value="updates"
						label="Auto-update"
						hint="Stable"
						defaultChecked
					/>
					<MenuSub>
						<MenuSubTrigger label="Language" hint="English" />
						<MenuSubContent>
							<MenuRadioGroup defaultValue="en">
								<MenuRadioItem value="en" label="English" hint="US" />
								<MenuRadioItem value="de" label="Deutsch" hint="DE" />
							</MenuRadioGroup>
						</MenuSubContent>
					</MenuSub>
				</MenuContent>
			</Menu>
			<Menu onAction={(value) => setPicked(value)}>
				<Trigger label="Narrow" />
				<MenuContent styles={styles.narrowPopup}>
					<MenuItem
						value="notifications"
						label="Workspace notification settings"
						hint="Daily"
					/>
					<MenuItem value="plan-narrow" label="Plan" hint="Free" />
				</MenuContent>
			</Menu>
			<Output value={picked()} />
		</div>
	)
}
