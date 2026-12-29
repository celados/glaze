import * as stylex from '@stylexjs/stylex'
import { createSignal, For, Show } from 'solid-js'

import type { IconComponent } from '../../src/primitives/icon'

import {
	IconBell,
	IconGlobe,
	IconMail,
	IconMonitor,
	IconMoon,
	IconShield,
	IconSun,
	IconUser,
} from '../../src/components/icons'
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectGroupLabel,
	SelectItem,
	SelectSeparator,
	SelectTrigger,
	type ListData,
} from '../../src/components/select'
import {
	selectDocsBasic,
	selectDocsDisabled,
	selectDocsError,
	selectDocsGroups,
	selectDocsIcons,
	selectDocsTimezones,
	selectDocsVariants,
} from '../../verification/fluid/docs-data/select'

// The sections of the FF Select docs page (app/docs/select/page.tsx), on UI
// SDK's Select: the rows are `items` on the root (labels before the list first
// opens and in server HTML), and `SelectContent` renders them as Glaze rows,
// or the story composes `SelectItem`s where rows carry icons.

const s = stylex.create({
	// FF `flex flex-wrap items-center gap-3`
	row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
})

const icons: Record<string, IconComponent> = {
	monitor: IconMonitor,
	sun: IconSun,
	moon: IconMoon,
	user: IconUser,
	mail: IconMail,
	bell: IconBell,
	shield: IconShield,
}

const data = (items: readonly { value: string; label: string }[]) =>
	items.map(({ value, label }) => ({ value, label }))

export function SelectDocsExample() {
	const [basic, setBasic] = createSignal<string | null>(null)
	return (
		<Select
			items={data(selectDocsBasic.items)}
			value={basic()}
			onValueChange={setBasic}
			placeholder={selectDocsBasic.placeholder}
		>
			<SelectTrigger />
			<SelectContent />
		</Select>
	)
}

export function SelectDocsVariants() {
	const [bordered, setBordered] = createSignal<string | null>(null)
	const [borderless, setBorderless] = createSignal<string | null>(null)
	const items = data(selectDocsVariants.items)
	return (
		<div {...stylex.props(s.row)}>
			<Select
				items={items}
				value={bordered()}
				onValueChange={setBordered}
				placeholder={selectDocsVariants.bordered}
			>
				<SelectTrigger variant="bordered" />
				<SelectContent />
			</Select>
			<Select
				items={items}
				value={borderless()}
				onValueChange={setBorderless}
				placeholder={selectDocsVariants.borderless}
			>
				<SelectTrigger variant="borderless" />
				<SelectContent />
			</Select>
		</div>
	)
}

/** The trigger shows the chosen row's icon (UI SDK's `SelectValueIcon`). */
export function SelectDocsIcons() {
	const [theme, setTheme] = createSignal<string | null>(selectDocsIcons.initial)
	return (
		<Select
			items={data(selectDocsIcons.items)}
			value={theme()}
			onValueChange={setTheme}
			placeholder={selectDocsIcons.placeholder}
		>
			<SelectTrigger />
			<SelectContent>
				<For each={selectDocsIcons.items}>
					{(item) => (
						<SelectItem
							value={item.value}
							label={item.label}
							icon={icons[item.icon]}
						/>
					)}
				</For>
			</SelectContent>
		</Select>
	)
}

const groupsData: ListData = selectDocsGroups.groups.flatMap((group, index) => [
	...(index > 0 ? [{ type: 'separator' as const }] : []),
	{ type: 'group' as const, label: group.label, items: data(group.items) },
])

export function SelectDocsGroups() {
	return (
		<Select items={groupsData} placeholder={selectDocsGroups.placeholder}>
			<SelectTrigger />
			<SelectContent>
				<For each={selectDocsGroups.groups}>
					{(group, g) => (
						<>
							<Show when={g() > 0}>
								<SelectSeparator />
							</Show>
							<SelectGroup>
								<SelectGroupLabel>{group.label}</SelectGroupLabel>
								<For each={group.items}>
									{(item) => (
										<SelectItem
											value={item.value}
											label={item.label}
											icon={icons[item.icon]}
										/>
									)}
								</For>
							</SelectGroup>
						</>
					)}
				</For>
			</SelectContent>
		</Select>
	)
}

/** Sixteen rows: the list scrolls, the keyboard keeps its row in view. */
export function SelectDocsScrollable() {
	const [timezone, setTimezone] = createSignal<string | null>(null)
	return (
		<Select
			items={data(selectDocsTimezones.items)}
			value={timezone()}
			onValueChange={setTimezone}
			placeholder={selectDocsTimezones.placeholder}
		>
			<SelectTrigger icon={IconGlobe} />
			<SelectContent />
		</Select>
	)
}

export function SelectDocsError() {
	const [role, setRole] = createSignal<string | null>(null)
	return (
		<Select
			items={data(selectDocsError.items)}
			value={role()}
			onValueChange={setRole}
			placeholder={selectDocsError.placeholder}
		>
			<SelectTrigger error={selectDocsError.error} />
			<SelectContent />
		</Select>
	)
}

export function SelectDocsDisabled() {
	return (
		<div {...stylex.props(s.row)}>
			<Select
				disabled
				items={[{ value: 'a', label: 'Option A' }]}
				placeholder={selectDocsDisabled.disabledPlaceholder}
			>
				<SelectTrigger />
				<SelectContent />
			</Select>
			<Select
				items={selectDocsDisabled.items.map(({ value, label, disabled }) => ({
					value,
					label,
					disabled,
				}))}
				placeholder={selectDocsDisabled.partialPlaceholder}
			>
				<SelectTrigger />
				<SelectContent />
			</Select>
		</div>
	)
}

/**
 * Glaze only: an icon-only trigger for narrow layouts (a mobile language
 * switch). `aria-label` names the control; the chosen language stays in the
 * trigger as visually hidden text, and the popup lists the full labels.
 */
export function SelectDocsIconOnly() {
	const [language, setLanguage] = createSignal<string | null>('en')
	return (
		<Select
			items={[
				{ value: 'en', label: 'English' },
				{ value: 'zh', label: '中文' },
				{ value: 'ja', label: '日本語' },
				{ value: 'es', label: 'Español' },
			]}
			value={language()}
			onValueChange={setLanguage}
		>
			<SelectTrigger
				iconOnly
				variant="borderless"
				icon={IconGlobe}
				aria-label="Language"
			/>
			<SelectContent />
		</Select>
	)
}
