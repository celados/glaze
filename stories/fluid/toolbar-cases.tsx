import * as stylex from '@stylexjs/stylex'
import { createSignal } from 'solid-js'

import {
	IconChevronDown,
	IconCopy,
	IconLink,
	IconPencil,
	IconRotateCw,
	IconShare,
	IconTrash,
	IconUndo2,
} from '../../src/components/icons'
import {
	Menu,
	MenuContent,
	MenuItem,
	MenuTrigger,
} from '../../src/components/menu'
import { Toggle, ToggleGroup } from '../../src/components/toggle'
import {
	createToolbarController,
	Toolbar,
	ToolbarButton,
	ToolbarGroup,
	ToolbarInput,
	ToolbarLink,
	ToolbarSeparator,
} from '../../src/components/toolbar'
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from '../../src/components/tooltip'
import { button } from '../../src/stylex/button'
import { Readout } from './input-story'

// Toolbar states on UI SDK's Toolbar with Glaze's look
// (docs/ui-sdk-migration/components/toolbar.md). The e2e is
// tests/storybook/toolbar.spec.ts and tests/conformance/toolbar.contract.ts.

const s = stylex.create({
	stack: { display: 'flex', flexDirection: 'column', gap: 12 },
})

function Log(props: { text: string }) {
	return <Readout name="log">{props.text}</Readout>
}

/**
 * Buttons, toggles and a link, one tab stop, a hairline between sets. The
 * glyph buttons name themselves with their tooltip, which shows the shortcut.
 */
export function ToolbarBasic(props: {
	surface?: boolean
	variant?: 'outline' | 'ghost'
}) {
	const [log, setLog] = createSignal('none')
	return (
		<div {...stylex.props(s.stack)}>
			<Toolbar
				aria-label="Formatting"
				surface={props.surface}
				variant={props.variant}
			>
				<ToolbarButton
					icon={IconUndo2}
					tooltip="Undo"
					shortcut="mod+z"
					onClick={() => setLog('Undo')}
				/>
				<ToolbarButton
					icon={IconRotateCw}
					tooltip="Redo"
					shortcut="mod+shift+z"
					onClick={() => setLog('Redo')}
				/>
				<ToolbarSeparator />
				<Toggle
					label="Bold"
					onPressedChange={(pressed) =>
						setLog(`Bold ${pressed ? 'on' : 'off'}`)
					}
				/>
				<Toggle label="Italic" />
				<ToolbarSeparator />
				<ToolbarButton
					icon={IconLink}
					label="Insert link"
					onClick={() => setLog('Insert link')}
				/>
			</Toolbar>
			<Log text={log()} />
		</div>
	)
}

/** A menu trigger rendered through a toolbar button; Down opens the menu. */
export function ToolbarMenu() {
	const [log, setLog] = createSignal('none')
	return (
		<div {...stylex.props(s.stack)}>
			<Toolbar aria-label="Document">
				<ToolbarButton label="Save" onClick={() => setLog('Saved')} />
				<Menu onAction={(value) => setLog(`Shared by ${value}`)}>
					<ToolbarButton
						icon={IconShare}
						label="Share"
						trailingIcon={IconChevronDown}
						render={(props) => <MenuTrigger {...props} />}
					/>
					<MenuContent>
						<MenuItem value="email" label="Email" />
						<MenuItem value="link" label="Copy link" />
					</MenuContent>
				</Menu>
				<ToolbarButton label="Print" onClick={() => setLog('Printed')} />
			</Toolbar>
			<Log text={log()} />
		</div>
	)
}

/** A field keeps Home, End and its caret's arrows. */
export function ToolbarField() {
	return (
		<Toolbar aria-label="Search tools">
			<ToolbarButton icon={IconCopy} aria-label="Copy" />
			<ToolbarInput aria-label="Find" placeholder="Find" />
			<ToolbarButton label="Next" />
		</Toolbar>
	)
}

/** Named groups and a toggle group, which is no tab stop of its own. */
export function ToolbarGroups() {
	return (
		<Toolbar aria-label="Editor">
			<ToolbarGroup aria-label="History">
				<ToolbarButton icon={IconUndo2} aria-label="Undo" />
				<ToolbarButton icon={IconRotateCw} aria-label="Redo" />
			</ToolbarGroup>
			<ToolbarSeparator />
			<ToggleGroup aria-label="Alignment" defaultValue={['left']}>
				<Toggle value="left" label="Left" />
				<Toggle value="center" label="Center" />
				<Toggle value="right" label="Right" />
			</ToggleGroup>
		</Toolbar>
	)
}

/**
 * A column: Up and Down move; the hairline runs across, and the tooltips open
 * on the right.
 */
export function ToolbarVertical() {
	return (
		<Toolbar aria-label="Tools" orientation="vertical">
			<ToolbarButton icon={IconPencil} tooltip="Draw" shortcut="p" />
			<ToolbarButton icon={IconCopy} tooltip="Duplicate" shortcut="mod+d" />
			<ToolbarSeparator />
			<ToolbarButton icon={IconTrash} tooltip="Delete" shortcut="backspace" />
		</Toolbar>
	)
}

/**
 * Text buttons with their shortcut at the end, and a glyph button whose
 * tooltip describes it (it keeps its `aria-label`).
 */
export function ToolbarShortcuts() {
	return (
		<Toolbar aria-label="File">
			<ToolbarButton label="Save" shortcut="mod+s" />
			<ToolbarButton label="Open" shortcut="mod+o" />
			<ToolbarSeparator />
			<ToolbarButton
				icon={IconShare}
				aria-label="Share"
				tooltip="Share with your team"
			/>
		</Toolbar>
	)
}

/**
 * A disabled button stays reachable and says why in a tooltip; one with
 * `focusableWhenDisabled={false}` is skipped. A disabled group disables its
 * items.
 */
export function ToolbarDisabled() {
	const [log, setLog] = createSignal('none')
	return (
		<div {...stylex.props(s.stack)}>
			<Toolbar aria-label="Message">
				<ToolbarButton label="Reply" onClick={() => setLog('Reply')} />
				<Tooltip>
					<ToolbarButton
						label="Archive"
						disabled
						onClick={() => setLog('Archive')}
						render={(props) => <TooltipTrigger {...props} />}
					/>
					<TooltipContent>Archiving is off for this inbox</TooltipContent>
				</Tooltip>
				<ToolbarButton
					label="Delete"
					disabled
					focusableWhenDisabled={false}
					onClick={() => setLog('Delete')}
				/>
				<ToolbarGroup aria-label="Move" disabled>
					<ToolbarButton label="Up" />
					<ToolbarButton label="Down" />
				</ToolbarGroup>
			</Toolbar>
			<Log text={log()} />
		</div>
	)
}

/** `disabled` on the toolbar: one tab stop, every item disabled. */
export function ToolbarAllDisabled() {
	return (
		<Toolbar aria-label="Locked" disabled>
			<ToolbarButton label="Bold" />
			<ToolbarInput aria-label="Find" />
		</Toolbar>
	)
}

/** `loop={false}`: the arrows stop at the ends. */
export function ToolbarNoLoop() {
	return (
		<Toolbar aria-label="Pages" loop={false}>
			<ToolbarButton label="First" />
			<ToolbarButton label="Previous" />
			<ToolbarButton label="Next" />
			<ToolbarButton label="Last" />
		</Toolbar>
	)
}

/** Links in a toolbar follow their `href`. */
export function ToolbarLinks() {
	return (
		<Toolbar aria-label="Help">
			<ToolbarLink href="#docs" label="Docs" />
			<ToolbarLink href="#changelog" icon={IconLink} label="Changelog" />
		</Toolbar>
	)
}

/** A controller focuses the toolbar from anywhere (Alt+F10 in editors). */
export function ToolbarController() {
	const controller = createToolbarController()
	return (
		<div {...stylex.props(s.stack)}>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => controller.focus()}
			>
				Focus toolbar
			</button>
			<Toolbar aria-label="Controlled" controller={controller}>
				<ToolbarButton label="Cut" />
				<ToolbarButton label="Copy" />
				<ToolbarButton label="Paste" />
			</Toolbar>
		</div>
	)
}

/** Native attributes, class, style and styles on the root and a button. */
export function ToolbarNativeProps() {
	return (
		<Toolbar
			aria-label="Native"
			id="native-toolbar"
			data-testid="native"
			class="app-toolbar"
			style={{ 'min-width': '200px' }}
		>
			<ToolbarButton
				label="Native button"
				id="native-button"
				data-testid="native-button"
				class="app-button"
				style={{ 'min-width': '120px' }}
			/>
		</Toolbar>
	)
}
