import type { IconComponent } from '@celados/glaze/primitives/icon'
import type { JSX } from '@solidjs/web'

import { Button } from '@celados/glaze/button'
import {
	Dialog,
	DialogBackdrop,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from '@celados/glaze/dialog'
import {
	Field,
	FieldControl,
	FieldGroup,
	FieldLabel,
} from '@celados/glaze/field'
import { IconMonitor, IconMoon, IconSun } from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from '@celados/glaze/select'
import { Switch } from '@celados/glaze/switch'
import { colors, font, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal, For, Show, untrack } from 'solid-js'

import {
	Sidebar,
	SidebarContent,
	SidebarGroup,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider,
} from '~/patterns/blocks/sidebar'

import { sidebarSettings } from './demo-data'
import { icons } from './demo-parts'

// Inside a dialog: a settings dialog with the sidebar inside. Three props make
// it fit: `collapsible="none"` drops the rail and the drawer, `persist={false}`
// skips the cookie, and a full height pins it to the dialog's. Below 640px the
// column hides and a Select at the top of the panel navigates.

const dialog = stylex.create({
	// The dialog's body is the canvas: no padding, a fixed height, and the
	// rail beside a panel that scrolls on its own.
	body: {
		display: 'flex',
		height: 'min(640px, calc(100dvh - 4rem))',
		padding: 0,
		gap: 0,
	},
	nav: {
		display: { default: 'none', '@media (min-width: 640px)': 'flex' },
		height: '100%',
		backgroundColor: `color-mix(in srgb, ${colors.overlayInk} 3%, transparent)`,
	},
	fill: { height: '100%', minHeight: 0 },
	navHeader: { paddingInline: 16, paddingTop: 20, paddingBottom: 8 },
	title: { fontVariationSettings: font.normal },
	srOnly: {
		position: 'absolute',
		width: 1,
		height: 1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
	},
	main: { display: 'flex', minWidth: 0, flex: 1, flexDirection: 'column' },
	panelHead: {
		display: 'flex',
		flexShrink: 0,
		flexDirection: 'column',
		gap: 4,
		paddingInline: 24,
		paddingTop: 20,
		paddingBottom: 16,
		paddingRight: 48,
	},
	mobileOnly: {
		display: { default: 'block', '@media (min-width: 640px)': 'none' },
	},
	wideOnly: {
		display: { default: 'none', '@media (min-width: 640px)': 'block' },
	},
	mobileTitle: {
		marginBottom: 12,
		fontSize: 16,
		lineHeight: 1.25,
		color: colors.foreground,
		fontVariationSettings: font.normal,
	},
	heading: {
		fontSize: 16,
		lineHeight: 1.25,
		color: colors.foreground,
		fontVariationSettings: font.normal,
	},
	subheading: { fontSize: size.text, color: colors.mutedForeground },
	scroll: { minHeight: 0, flex: 1 },
	scrollContent: { display: 'block', width: '100%', minWidth: 0 },
	panel: {
		display: 'flex',
		flexDirection: 'column',
		gap: 24,
		paddingInline: 24,
		paddingBottom: 24,
	},
	list: { display: 'flex', flexDirection: 'column' },
	settingRow: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 24,
		paddingBlock: 16,
		borderBottomWidth: { default: 1, ':last-child': 0 },
		borderBottomStyle: 'solid',
		borderBottomColor: `color-mix(in oklab, ${colors.border} 60%, transparent)`,
	},
	settingText: {
		display: 'flex',
		minWidth: 0,
		flexDirection: 'column',
		gap: 2,
	},
	settingLabel: { fontSize: size.text, color: colors.foreground },
	settingDescription: { fontSize: 12, color: colors.mutedForeground },
	settingControl: { flexShrink: 0 },
	inviteRow: { paddingTop: 16 },
})

function SettingRow(props: {
	label: string
	description?: string
	children: JSX.Element
}) {
	return (
		<div {...stylex.props(dialog.settingRow)}>
			<div {...stylex.props(dialog.settingText)}>
				<span {...stylex.props(dialog.settingLabel)}>{props.label}</span>
				<Show when={props.description}>
					<span {...stylex.props(dialog.settingDescription)}>
						{props.description}
					</span>
				</Show>
			</div>
			<div {...stylex.props(dialog.settingControl)}>{props.children}</div>
		</div>
	)
}

function Choice(props: {
	value: string
	onChange: (value: string) => void
	placeholder: string
	options: readonly { value: string; label: string; icon?: IconComponent }[]
	variant?: 'borderless'
}) {
	return (
		<Select
			placeholder={props.placeholder}
			items={props.options.map((option) => ({
				value: option.value,
				label: option.label,
			}))}
			value={props.value || null}
			onValueChange={(value) => props.onChange(value ?? '')}
		>
			<SelectTrigger variant={props.variant} aria-label={props.placeholder} />
			<SelectContent>
				<For each={props.options}>
					{(option) => (
						<SelectItem
							value={option.value}
							icon={option.icon}
							label={option.label}
						/>
					)}
				</For>
			</SelectContent>
		</Select>
	)
}

function SwitchRow(props: {
	label: string
	description: string
	initial: boolean
}) {
	const [on, setOn] = createSignal(untrack(() => props.initial))
	return (
		<SettingRow label={props.label} description={props.description}>
			<Switch aria-label={props.label} checked={on()} onCheckedChange={setOn} />
		</SettingRow>
	)
}

function SectionPanel(props: { id: string }) {
	const [name, setName] = createSignal('Acme Inc')
	const [language, setLanguage] = createSignal('en')
	const [timezone, setTimezone] = createSignal('utc+1')
	const [theme, setTheme] = createSignal('system')
	const [density, setDensity] = createSignal('default')
	const [roles, setRoles] = createSignal<Record<string, string>>(
		Object.fromEntries(sidebarSettings.members.map((m) => [m.email, m.role])),
	)
	return (
		<Show
			when={props.id !== 'general'}
			fallback={
				<>
					<FieldGroup>
						<Field>
							<FieldLabel>Workspace name</FieldLabel>
							<FieldControl
								value={name()}
								onInput={(event) => setName(event.currentTarget.value)}
								placeholder="Acme Inc"
							/>
						</Field>
					</FieldGroup>
					<div {...stylex.props(dialog.list)}>
						<SettingRow
							label="Language"
							description="Used for the interface and emails."
						>
							<Choice
								value={language()}
								onChange={setLanguage}
								placeholder="Language"
								options={sidebarSettings.languages}
							/>
						</SettingRow>
						<SettingRow
							label="Timezone"
							description="Dates and reminders follow it."
						>
							<Choice
								value={timezone()}
								onChange={setTimezone}
								placeholder="Timezone"
								options={sidebarSettings.timezones}
							/>
						</SettingRow>
					</div>
				</>
			}
		>
			<div {...stylex.props(dialog.list)}>
				<Show when={props.id === 'notifications'}>
					<SwitchRow
						label="Daily digest"
						description="One email each morning with what changed."
						initial
					/>
					<SwitchRow
						label="Mentions"
						description="When someone @-mentions you."
						initial
					/>
					<SwitchRow
						label="Product updates"
						description="New features, once a month at most."
						initial={false}
					/>
				</Show>
				<Show when={props.id === 'appearance'}>
					<SettingRow
						label="Theme"
						description="Follows the system unless you pick one."
					>
						<Choice
							value={theme()}
							onChange={setTheme}
							placeholder="Theme"
							options={[
								{ value: 'system', label: 'System', icon: IconMonitor },
								{ value: 'light', label: 'Light', icon: IconSun },
								{ value: 'dark', label: 'Dark', icon: IconMoon },
							]}
						/>
					</SettingRow>
					<SettingRow
						label="Density"
						description="Row height across lists and tables."
					>
						<Choice
							value={density()}
							onChange={setDensity}
							placeholder="Density"
							options={[
								{ value: 'default', label: 'Default' },
								{ value: 'compact', label: 'Compact' },
							]}
						/>
					</SettingRow>
				</Show>
				<Show when={props.id === 'security'}>
					<SwitchRow
						label="Two-factor authentication"
						description="A code from your authenticator app at sign-in."
						initial
					/>
					<SwitchRow
						label="New sign-in alerts"
						description="Email when a new device signs in."
						initial
					/>
					<SettingRow
						label="Active sessions"
						description="3 devices are signed in right now."
					>
						<Button
							variant="secondary"
							size="compact"
							label="Sign out everywhere"
						/>
					</SettingRow>
				</Show>
				<Show when={props.id === 'members'}>
					<For each={sidebarSettings.members}>
						{(member) => (
							<SettingRow label={member.name} description={member.email}>
								<Choice
									value={roles()[member.email]}
									onChange={(role) =>
										setRoles((prev) => ({ ...prev, [member.email]: role }))
									}
									placeholder="Role"
									variant="borderless"
									options={[
										{ value: 'owner', label: 'Owner' },
										{ value: 'admin', label: 'Admin' },
										{ value: 'member', label: 'Member' },
									]}
								/>
							</SettingRow>
						)}
					</For>
					<div {...stylex.props(dialog.inviteRow)}>
						<Button variant="secondary" size="compact" label="Invite people" />
					</div>
				</Show>
			</div>
		</Show>
	)
}

/**
 * A settings dialog: the xl Dialog as a canvas, a non-collapsing Sidebar of
 * sections down its left edge, a scrolling panel for the section's controls.
 * Below `sm` the column hides and a Select at the top of the panel navigates.
 */
function SettingsDialog(props: {
	open: boolean
	onOpenChange: (open: boolean) => void
}) {
	const [section, setSection] = createSignal('general')
	const current = createMemo(
		() =>
			sidebarSettings.sections.find((item) => item.id === section()) ??
			sidebarSettings.sections[0],
	)
	return (
		<Dialog open={props.open} onOpenChange={(open) => props.onOpenChange(open)}>
			<DialogBackdrop />
			<DialogContent width="xl" contentStyles={dialog.body}>
				<SidebarProvider
					persist={false}
					shortcut={null}
					width="13rem"
					styles={dialog.fill}
				>
					<Sidebar collapsible="none" styles={dialog.nav}>
						<SidebarHeader styles={dialog.navHeader}>
							<DialogTitle {...stylex.props(dialog.title)}>
								Settings
							</DialogTitle>
							<DialogDescription {...stylex.props(dialog.srOnly)}>
								Workspace and account settings.
							</DialogDescription>
						</SidebarHeader>
						<SidebarContent>
							<SidebarGroup>
								<SidebarGroupLabel>Workspace</SidebarGroupLabel>
								{/* Rows are the whole surface here: keyboard focus moves the
								    highlight instead of drawing a ring. */}
								<SidebarMenu focusRing={false}>
									<For each={sidebarSettings.sections}>
										{(item) => (
											<SidebarMenuItem>
												<SidebarMenuButton
													icon={icons[item.icon]}
													isActive={item.id === section()}
													onClick={() => setSection(item.id)}
													label={item.label}
												/>
											</SidebarMenuItem>
										)}
									</For>
								</SidebarMenu>
							</SidebarGroup>
						</SidebarContent>
					</Sidebar>
					<div {...stylex.props(dialog.main)}>
						{/* Panel header: clear of the dialog's close button. */}
						<div {...stylex.props(dialog.panelHead)}>
							<div {...stylex.props(dialog.mobileOnly)}>
								<h2 {...stylex.props(dialog.mobileTitle)}>Settings</h2>
								<Select
									placeholder="Section"
									items={sidebarSettings.sections.map((item) => ({
										value: item.id,
										label: item.label,
									}))}
									value={section() || null}
									onValueChange={(value) => setSection(value ?? '')}
								>
									<SelectTrigger aria-label="Section" />
									<SelectContent>
										<For each={sidebarSettings.sections}>
											{(item) => (
												<SelectItem
													value={item.id}
													icon={icons[item.icon]}
													label={item.label}
												/>
											)}
										</For>
									</SelectContent>
								</Select>
							</div>
							<h3 {...stylex.props(dialog.heading, dialog.wideOnly)}>
								{current().label}
							</h3>
							<p {...stylex.props(dialog.subheading, dialog.wideOnly)}>
								{current().description}
							</p>
						</div>
						<ScrollArea styles={dialog.scroll}>
							<ScrollAreaViewport>
								<ScrollAreaContent styles={dialog.scrollContent}>
									<div {...stylex.props(dialog.panel)}>
										<SectionPanel id={current().id} />
									</div>
								</ScrollAreaContent>
							</ScrollAreaViewport>
							<ScrollAreaScrollbar />
						</ScrollArea>
					</div>
				</SidebarProvider>
			</DialogContent>
		</Dialog>
	)
}

export default function SettingsDialogDemo() {
	const [open, setOpen] = createSignal(false)
	return (
		<>
			<Button
				variant="secondary"
				label="Open settings"
				onClick={() => setOpen(true)}
			/>
			<SettingsDialog open={open()} onOpenChange={setOpen} />
		</>
	)
}
