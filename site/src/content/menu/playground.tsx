import type { JSX } from '@solidjs/web'

import {
	IconBell,
	IconChevronDown,
	IconMail,
	IconMonitor,
	IconMoon,
	IconPalette,
	IconSettings,
	IconShield,
	IconSun,
} from '@celados/glaze/icons'
import {
	Listbox,
	ListboxGroup,
	ListboxGroupLabel,
	ListboxItem,
	ListboxSeparator,
} from '@celados/glaze/listbox'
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
} from '@celados/glaze/menu'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

import type { Playground, PlaygroundValues } from '../types'

// FF's Dropdown playground (lib/docs/playgrounds/dropdown.tsx): a popup menu
// or the inline panel, single, multiple or action rows, groups, a disabled
// row and a submenu. Glaze's menu has no search field, so FF's Search and
// Create from query controls are left out.

const s = stylex.create({
	demo: { paddingTop: 24 },
	panel: { width: 288, maxWidth: '100%' },
})

const items = [
	{ icon: IconMail, iconName: 'IconMail', label: 'Email', group: 'Account' },
	{
		icon: IconBell,
		iconName: 'IconBell',
		label: 'Notifications',
		group: 'Account',
	},
	{
		icon: IconShield,
		iconName: 'IconShield',
		label: 'Privacy',
		group: 'Account',
	},
	{
		icon: IconSettings,
		iconName: 'IconSettings',
		label: 'General',
		group: 'Appearance',
	},
	{
		icon: IconPalette,
		iconName: 'IconPalette',
		label: 'Theme',
		group: 'Appearance',
	},
	{
		icon: IconMonitor,
		iconName: 'IconMonitor',
		label: 'Display',
		group: 'Appearance',
	},
]
const groups = ['Account', 'Appearance']
const disabledLabel = 'Privacy'
const submenuLabel = 'Theme'
const themes = [
	{ icon: IconSun, iconName: 'IconSun', label: 'Light' },
	{ icon: IconMoon, iconName: 'IconMoon', label: 'Dark' },
	{ icon: IconMonitor, iconName: 'IconMonitor', label: 'System' },
]

type Row = (typeof items)[number]

function Demo(props: { values: PlaygroundValues }) {
	const [selected, setSelected] = createSignal<string | null>('Email')
	const [picked, setPicked] = createSignal(['Email', 'Notifications'])
	const [theme, setTheme] = createSignal('System')
	const icon = (glyph: Row['icon']) => (props.values.icons ? glyph : undefined)
	const disabled = (row: Row) =>
		!!props.values.disabledRow && row.label === disabledLabel
	// A submenu is a popup too, so the inline panel has none.
	const submenu = () => props.values.mode === 'menu' && !!props.values.submenu
	const grouped = (render: (row: Row) => JSX.Element) =>
		props.values.groups ? (
			<For each={groups}>
				{(group, index) => (
					<>
						<Show when={index() > 0}>
							{props.values.mode === 'menu' ? (
								<MenuSeparator />
							) : (
								<ListboxSeparator />
							)}
						</Show>
						{props.values.mode === 'menu' ? (
							<MenuGroup>
								<MenuGroupLabel>{group}</MenuGroupLabel>
								<For each={items.filter((row) => row.group === group)}>
									{render}
								</For>
							</MenuGroup>
						) : (
							<ListboxGroup>
								<ListboxGroupLabel>{group}</ListboxGroupLabel>
								<For each={items.filter((row) => row.group === group)}>
									{render}
								</For>
							</ListboxGroup>
						)}
					</>
				)}
			</For>
		) : (
			<For each={items}>{render}</For>
		)
	// A row is rendered once per item by <For>, whose callback is not a
	// tracking scope: the controls are read inside the JSX expression.
	const menuRow = (row: Row) => (
		<>
			{submenu() && row.label === submenuLabel ? (
				<MenuSub>
					<MenuSubTrigger label={row.label} icon={icon(row.icon)} />
					<MenuSubContent>
						<MenuRadioGroup value={theme()} onValueChange={setTheme}>
							<For each={themes}>
								{(item) => (
									<MenuRadioItem
										value={item.label}
										label={item.label}
										icon={icon(item.icon)}
									/>
								)}
							</For>
						</MenuRadioGroup>
					</MenuSubContent>
				</MenuSub>
			) : props.values.selection === 'single' ? (
				<MenuRadioItem
					value={row.label}
					label={row.label}
					icon={icon(row.icon)}
					disabled={disabled(row)}
				/>
			) : props.values.selection === 'multiple' ? (
				<MenuCheckboxItem
					value={row.label}
					label={row.label}
					icon={icon(row.icon)}
					disabled={disabled(row)}
					checked={picked().includes(row.label)}
					onCheckedChange={(on) =>
						setPicked((all) =>
							on ? [...all, row.label] : all.filter((x) => x !== row.label),
						)
					}
				/>
			) : (
				<MenuItem
					value={row.label}
					label={row.label}
					icon={icon(row.icon)}
					disabled={disabled(row)}
				/>
			)}
		</>
	)
	const panelRow = (row: Row) => (
		<ListboxItem
			value={row.label}
			label={row.label}
			icon={icon(row.icon)}
			disabled={disabled(row)}
		/>
	)
	const trigger = () =>
		props.values.selection === 'single'
			? (selected() ?? 'Choose')
			: props.values.selection === 'multiple'
				? `Filters · ${picked().length}`
				: 'Open menu'
	return (
		<div {...stylex.attrs(s.demo)}>
			<Show
				when={props.values.mode === 'menu'}
				fallback={
					<div {...stylex.attrs(s.panel)}>
						<Show
							when={props.values.selection === 'multiple'}
							fallback={
								<Listbox
									aria-label="Settings"
									value={
										props.values.selection === 'single' ? selected() : null
									}
									onValueChange={(value) => {
										if (props.values.selection === 'single') setSelected(value)
									}}
								>
									{grouped(panelRow)}
								</Listbox>
							}
						>
							<Listbox
								aria-label="Settings"
								multiple
								value={picked()}
								onValueChange={setPicked}
							>
								{grouped(panelRow)}
							</Listbox>
						</Show>
					</div>
				}
			>
				<Menu>
					<MenuTrigger
						render={(trigger_) => (
							<button
								{...trigger_}
								{...button({ variant: 'ghost', trailingIcon: true })}
							>
								{trigger()}
								<IconChevronDown {...buttonStyle().icon()} />
							</button>
						)}
					/>
					<MenuContent>
						<Show
							when={props.values.selection === 'single'}
							fallback={grouped(menuRow)}
						>
							<MenuRadioGroup
								value={selected() ?? ''}
								onValueChange={setSelected}
							>
								{grouped(menuRow)}
							</MenuRadioGroup>
						</Show>
					</MenuContent>
				</Menu>
			</Show>
		</div>
	)
}

/** The menu as set, written as Solid code. */
function code(values: PlaygroundValues) {
	const on = (key: string) => values[key] === true
	const inline = values.mode === 'inline'
	const selection = values.selection as 'single' | 'multiple' | 'none'
	const submenu = !inline && on('submenu')
	const iconOf = (row: { iconName: string }) =>
		on('icons') ? ` icon={${row.iconName}}` : ''
	const used = new Set<string>()
	const lines: string[] = []
	const rowLine = (row: Row) => {
		if (on('icons')) used.add(row.iconName)
		const disabled =
			on('disabledRow') && row.label === disabledLabel ? ' disabled' : ''
		if (submenu && row.label === submenuLabel) {
			for (const theme of themes) if (on('icons')) used.add(theme.iconName)
			return [
				'<MenuSub>',
				`\t<MenuSubTrigger label="${row.label}"${iconOf(row)} />`,
				'\t<MenuSubContent>',
				'\t\t<MenuRadioGroup value={theme()} onValueChange={setTheme}>',
				...themes.map(
					(theme) =>
						`\t\t\t<MenuRadioItem value="${theme.label}" label="${theme.label}"${iconOf(theme)} />`,
				),
				'\t\t</MenuRadioGroup>',
				'\t</MenuSubContent>',
				'</MenuSub>',
			]
		}
		const part = inline
			? 'ListboxItem'
			: selection === 'single'
				? 'MenuRadioItem'
				: selection === 'multiple'
					? 'MenuCheckboxItem'
					: 'MenuItem'
		return [
			`<${part} value="${row.label}" label="${row.label}"${iconOf(row)}${disabled} />`,
		]
	}
	const body: string[] = []
	if (on('groups')) {
		groups.forEach((group, index) => {
			if (index > 0)
				body.push(inline ? '<ListboxSeparator />' : '<MenuSeparator />')
			body.push(inline ? '<ListboxGroup>' : '<MenuGroup>')
			body.push(
				`\t<${inline ? 'ListboxGroupLabel' : 'MenuGroupLabel'}>${group}</${inline ? 'ListboxGroupLabel' : 'MenuGroupLabel'}>`,
			)
			for (const row of items.filter((r) => r.group === group))
				body.push(...rowLine(row).map((l) => `\t${l}`))
			body.push(inline ? '</ListboxGroup>' : '</MenuGroup>')
		})
	} else for (const row of items) body.push(...rowLine(row))
	const indent = (n: number) => (l: string) => '\t'.repeat(n) + l
	const parts = inline
		? [
				'Listbox',
				'ListboxItem',
				...(on('groups')
					? ['ListboxGroup', 'ListboxGroupLabel', 'ListboxSeparator']
					: []),
			]
		: [
				'Menu',
				'MenuContent',
				'MenuTrigger',
				...(selection === 'single' || submenu
					? ['MenuRadioGroup', 'MenuRadioItem']
					: []),
				...(selection === 'multiple' ? ['MenuCheckboxItem'] : []),
				...(selection === 'none' ? ['MenuItem'] : []),
				...(on('groups')
					? ['MenuGroup', 'MenuGroupLabel', 'MenuSeparator']
					: []),
				...(submenu ? ['MenuSub', 'MenuSubContent', 'MenuSubTrigger'] : []),
			]
	if (!inline) used.add('IconChevronDown')
	if (used.size)
		lines.push(
			`import { ${[...used].sort().join(', ')} } from '@celados/glaze/icons'`,
		)
	lines.push(
		`import { ${parts.sort().join(', ')} } from '@celados/glaze/${inline ? 'listbox' : 'menu'}'`,
	)
	if (!inline)
		lines.push(
			"import { button, buttonStyle } from '@celados/glaze/stylex/button'",
		)
	lines.push("import { createSignal } from 'solid-js'")
	lines.push('')
	lines.push('export default function Settings() {')
	if (selection === 'single')
		lines.push(
			"\tconst [selected, setSelected] = createSignal<string | null>('Email')",
		)
	if (selection === 'multiple')
		lines.push(
			"\tconst [picked, setPicked] = createSignal(['Email', 'Notifications'])",
		)
	if (submenu) lines.push("\tconst [theme, setTheme] = createSignal('System')")
	lines.push('\treturn (')
	if (inline) {
		const value =
			selection === 'single'
				? ' value={selected()} onValueChange={setSelected}'
				: selection === 'multiple'
					? ' multiple value={picked()} onValueChange={setPicked}'
					: ''
		lines.push(`\t\t<Listbox aria-label="Settings"${value}>`)
		lines.push(...body.map(indent(3)))
		lines.push('\t\t</Listbox>')
	} else {
		const label =
			selection === 'single'
				? "{selected() ?? 'Choose'}"
				: selection === 'multiple'
					? '{`Filters · ${picked().length}`}'
					: 'Open menu'
		lines.push('\t\t<Menu>')
		lines.push('\t\t\t<MenuTrigger')
		lines.push('\t\t\t\trender={(props) => (')
		lines.push(
			"\t\t\t\t\t<button {...props} {...button({ variant: 'ghost', trailingIcon: true })}>",
		)
		lines.push(`\t\t\t\t\t\t${label}`)
		lines.push('\t\t\t\t\t\t<IconChevronDown {...buttonStyle().icon()} />')
		lines.push('\t\t\t\t\t</button>')
		lines.push('\t\t\t\t)}')
		lines.push('\t\t\t/>')
		lines.push('\t\t\t<MenuContent>')
		if (selection === 'single') {
			lines.push(
				"\t\t\t\t<MenuRadioGroup value={selected() ?? ''} onValueChange={setSelected}>",
			)
			lines.push(...body.map(indent(5)))
			lines.push('\t\t\t\t</MenuRadioGroup>')
		} else lines.push(...body.map(indent(4)))
		lines.push('\t\t\t</MenuContent>')
		lines.push('\t\t</Menu>')
	}
	lines.push('\t)')
	lines.push('}')
	return lines.join('\n')
}

export const playground: Playground = {
	Component: Demo,
	controls: [
		{
			key: 'mode',
			label: 'Mode',
			section: 'Dropdown',
			options: [
				{ value: 'menu', label: 'Menu' },
				{ value: 'inline', label: 'Inline panel' },
			],
		},
		{
			key: 'selection',
			label: 'Selection',
			options: [
				{ value: 'single', label: 'Single' },
				{ value: 'multiple', label: 'Multiple' },
				{ value: 'none', label: 'Actions' },
			],
		},
		{ key: 'icons', label: 'Icons', section: 'Rows', toggle: true },
		{ key: 'groups', label: 'Groups', toggle: true },
		{ key: 'disabledRow', label: 'Disabled row', toggle: true },
		{ key: 'submenu', label: 'Submenu', toggle: true },
	],
	initial: {
		mode: 'menu',
		selection: 'single',
		icons: true,
		groups: false,
		disabledRow: false,
		submenu: true,
	},
	code,
	stage: { minHeight: 360, align: 'top' },
}
