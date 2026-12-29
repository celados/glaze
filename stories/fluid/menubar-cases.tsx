import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import { IconCopy, IconPencil, IconTrash } from '../../src/components/icons'
import {
	Menu,
	MenuCheckboxItem,
	MenuContent,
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
import { createMenubarController, Menubar } from '../../src/components/menubar'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Review states of the UI SDK Menubar (docs/ui-sdk-migration/components/
// menubar.md): Glaze Menus in a Glaze Menubar, each trigger in the bar's ghost
// look. The e2e is tests/storybook/menubar.spec.ts and
// tests/conformance/menubar.contract.ts.

const styles = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 12 },
	stage: { display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
})

function Output(props: { value: string }) {
	return (
		<Readout name="picked" label="Picked">
			{props.value}
		</Readout>
	)
}

/** File, Edit and View: submenus, shortcuts, a disabled row, checkboxes, radios. */
export function MenubarBasic() {
	const [picked, setPicked] = createSignal('none')
	const chose = (value: string) => setPicked(value)
	return (
		<div {...stylex.attrs(styles.column)}>
			<Menubar aria-label="Application">
				<Menu onAction={chose}>
					<MenuTrigger>File</MenuTrigger>
					<MenuContent>
						<MenuItem value="new" label="New Document" shortcut="mod+n" />
						<MenuItem value="open" label="Open…" shortcut="mod+o" />
						<MenuSub>
							<MenuSubTrigger label="Open Recent" />
							<MenuSubContent>
								<For each={['Q3 roadmap', 'Launch checklist', 'Offsite notes']}>
									{(name) => <MenuItem value={name} label={name} />}
								</For>
							</MenuSubContent>
						</MenuSub>
						<MenuSeparator />
						<MenuItem value="print" label="Print…" shortcut="mod+p" />
					</MenuContent>
				</Menu>
				<Menu onAction={chose}>
					<MenuTrigger>Edit</MenuTrigger>
					<MenuContent>
						<MenuItem value="undo" label="Undo" shortcut="mod+z" disabled />
						<MenuItem value="redo" label="Redo" shortcut="mod+shift+z" />
						<MenuSeparator />
						<MenuItem value="cut" label="Cut" icon={IconPencil} />
						<MenuItem value="copy" label="Copy" icon={IconCopy} />
						<MenuItem
							value="delete"
							label="Delete"
							icon={IconTrash}
							destructive
						/>
					</MenuContent>
				</Menu>
				<Menu
					onCheckedChange={(checked, details) =>
						setPicked(`${details.value} ${checked ? 'on' : 'off'}`)
					}
					onValueChange={(value) => setPicked(`${value} appearance`)}
				>
					<MenuTrigger>View</MenuTrigger>
					<MenuContent>
						<MenuCheckboxItem value="ruler" label="Show Ruler" />
						<MenuCheckboxItem
							value="word-count"
							label="Show Word Count"
							defaultChecked
						/>
						<MenuSeparator />
						<MenuGroup>
							<MenuGroupLabel>Appearance</MenuGroupLabel>
							<MenuRadioGroup defaultValue="system">
								<MenuRadioItem value="light" label="Light" />
								<MenuRadioItem value="dark" label="Dark" />
								<MenuRadioItem value="system" label="System" />
							</MenuRadioGroup>
						</MenuGroup>
					</MenuContent>
				</Menu>
			</Menubar>
			<Output value={picked()} />
		</div>
	)
}

/** `orientation="vertical"`: Up and Down between triggers; menus open beside. */
export function MenubarVertical() {
	const [picked, setPicked] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.stage)}>
			<Menubar aria-label="Mailboxes" orientation="vertical">
				<For each={['Inbox', 'Drafts', 'Archive']}>
					{(label) => (
						<Menu onAction={(value) => setPicked(value)}>
							<MenuTrigger>{label}</MenuTrigger>
							<MenuContent>
								<MenuItem value={`open ${label}`} label={`Open ${label}`} />
								<MenuItem value={`read ${label}`} label="Mark all as read" />
							</MenuContent>
						</Menu>
					)}
				</For>
			</Menubar>
			<Output value={picked()} />
		</div>
	)
}

/** A disabled trigger stays focusable; a disabled bar keeps its tab stop. */
export function MenubarDisabled() {
	return (
		<div {...stylex.attrs(styles.column)}>
			<Menubar aria-label="Document">
				<Menu>
					<MenuTrigger>File</MenuTrigger>
					<MenuContent>
						<MenuItem value="save" label="Save" />
					</MenuContent>
				</Menu>
				<Menu>
					<MenuTrigger disabled>Share</MenuTrigger>
					<MenuContent>
						<MenuItem value="email" label="Email link" />
					</MenuContent>
				</Menu>
				<Menu>
					<MenuTrigger>Help</MenuTrigger>
					<MenuContent>
						<MenuItem value="docs" label="Documentation" />
					</MenuContent>
				</Menu>
			</Menubar>
			<Menubar aria-label="Locked" disabled>
				<Menu>
					<MenuTrigger>Format</MenuTrigger>
					<MenuContent>
						<MenuItem value="save" label="Save" />
					</MenuContent>
				</Menu>
				<Menu>
					<MenuTrigger>Insert</MenuTrigger>
					<MenuContent>
						<MenuItem value="undo" label="Undo" />
					</MenuContent>
				</Menu>
			</Menubar>
		</div>
	)
}

const fileData: MenuData = [
	{ value: 'new', label: 'New File', shortcut: 'mod+alt+n' },
	{ value: 'open', label: 'Open…' },
	{ type: 'separator' },
	{
		type: 'submenu',
		label: 'Share',
		items: [
			{ value: 'email', label: 'Email link' },
			{ value: 'messages', label: 'Messages' },
		],
	},
]

/** Each Menu from `items`: Glaze rows, and the shortcuts bound while closed. */
export function MenubarFromData() {
	const [picked, setPicked] = createSignal('none')
	return (
		<div {...stylex.attrs(styles.column)}>
			<Menubar aria-label="Application">
				<Menu items={fileData} onAction={(value) => setPicked(value)}>
					<MenuTrigger>File</MenuTrigger>
					<MenuContent />
				</Menu>
				<Menu items={['Undo', 'Redo']} onAction={(value) => setPicked(value)}>
					<MenuTrigger>Edit</MenuTrigger>
					<MenuContent />
				</Menu>
			</Menubar>
			<Output value={picked()} />
		</div>
	)
}

/** A long menu scrolls inside the room below its trigger. */
export function MenubarLong() {
	const fonts = Array.from({ length: 40 }, (_, i) => `Font ${i + 1}`)
	return (
		<Menubar aria-label="Format">
			<Menu>
				<MenuTrigger>Fonts</MenuTrigger>
				<MenuContent>
					<For each={fonts}>
						{(name) => <MenuItem value={name} label={name} />}
					</For>
				</MenuContent>
			</Menu>
			<Menu>
				<MenuTrigger>Size</MenuTrigger>
				<MenuContent>
					<MenuItem value="small" label="Small" />
					<MenuItem value="large" label="Large" />
				</MenuContent>
			</Menu>
		</Menubar>
	)
}

/** `createMenubarController()`: a button outside moves focus into the bar. */
export function MenubarController() {
	const menubar = createMenubarController()
	return (
		<div {...stylex.attrs(styles.stage)}>
			<button
				type="button"
				onClick={() => menubar.focus()}
				{...button({ variant: 'secondary' })}
			>
				Focus menubar
			</button>
			<Menubar aria-label="Application" controller={menubar}>
				<Menu>
					<MenuTrigger>File</MenuTrigger>
					<MenuContent>
						<MenuItem value="new" label="New" />
					</MenuContent>
				</Menu>
				<Menu>
					<MenuTrigger>Edit</MenuTrigger>
					<MenuContent>
						<MenuItem value="undo" label="Undo" />
					</MenuContent>
				</Menu>
			</Menubar>
		</div>
	)
}

/** Right to left: the arrows swap and submenus open to the left. */
export function MenubarRtl() {
	return (
		<div dir="rtl">
			<Menubar aria-label="תפריט">
				<Menu>
					<MenuTrigger>קובץ</MenuTrigger>
					<MenuContent>
						<MenuItem value="new" label="חדש" />
						<MenuSub>
							<MenuSubTrigger label="שתף" />
							<MenuSubContent>
								<MenuItem value="email" label="דואר" />
							</MenuSubContent>
						</MenuSub>
					</MenuContent>
				</Menu>
				<Menu>
					<MenuTrigger>עריכה</MenuTrigger>
					<MenuContent>
						<MenuItem value="undo" label="בטל" />
					</MenuContent>
				</Menu>
			</Menubar>
		</div>
	)
}

/** Native attributes, `class`, `style` and a handler land on the bar. */
export function MenubarNativeProps() {
	const [keys, setKeys] = createSignal(0)
	return (
		<div {...stylex.attrs(styles.column)}>
			<Menubar
				aria-label="Native"
				id="native-menubar"
				data-testid="native-menubar"
				class="app-bar"
				style={{ 'padding-inline': '4px' }}
				onKeyDown={() => setKeys(keys() + 1)}
			>
				<Menu>
					<MenuTrigger>File</MenuTrigger>
					<MenuContent>
						<MenuItem value="new" label="New" />
					</MenuContent>
				</Menu>
			</Menubar>
			<Readout name="keys">{keys()}</Readout>
		</div>
	)
}
