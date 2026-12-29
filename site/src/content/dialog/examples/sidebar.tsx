import type { JSX } from '@solidjs/web'

import {
	Dialog,
	DialogBackdrop,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from '@celados/glaze/dialog'
import { Field, FieldControl, FieldLabel } from '@celados/glaze/field'
import {
	IconBell,
	IconMonitor,
	IconMoon,
	IconPalette,
	IconSettings,
	IconShield,
	IconSun,
	IconUsers,
} from '@celados/glaze/icons'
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
import { button } from '@celados/glaze/stylex/button'
import { Switch } from '@celados/glaze/switch'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@celados/glaze/tabs'
import { colors, font, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

// A settings dialog: the `xl` Dialog as a canvas, a column of sections down
// its left edge (vertical Tabs), and a scrolling panel for the section's
// controls. Below `sm` the column would leave no room for the panel, so it
// hides and a Select at the top of the panel takes over navigation.

const sm = '@media (min-width: 640px)'

const s = stylex.create({
	// The dialog's padding gives way to the two-column shell; the height is
	// fixed so the panel scrolls inside it.
	body: {
		flexDirection: 'row',
		gap: 0,
		padding: 0,
		height: 'min(640px, calc(100dvh - 4rem))',
	},
	shell: {
		display: 'flex',
		alignItems: 'stretch',
		flexGrow: 1,
		minWidth: 0,
		gap: 0,
	},
	sidebar: {
		display: { default: 'none', [sm]: 'flex' },
		flexDirection: 'column',
		gap: 8,
		flexShrink: 0,
		width: '13rem',
		boxSizing: 'border-box',
		paddingInline: 12,
		paddingBlock: 20,
		backgroundColor: `color-mix(in srgb, ${colors.overlayInk} 3%, transparent)`,
	},
	// Headings here are labels, not a headline: the dialog's own title weight
	// would out-shout the nav beneath it.
	sidebarTitle: {
		paddingInline: 4,
		paddingBottom: 8,
		fontVariationSettings: font.normal,
	},
	groupLabel: {
		paddingInline: 4,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
	},
	srOnly: {
		position: 'absolute',
		width: 1,
		height: 1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
	},
	main: { display: 'flex', flexDirection: 'column', flexGrow: 1, minWidth: 0 },
	// pr-12 keeps clear of the dialog's ✕.
	head: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		flexShrink: 0,
		paddingTop: 20,
		paddingBottom: 16,
		paddingInlineStart: 24,
		paddingInlineEnd: 48,
	},
	narrow: {
		display: { default: 'flex', [sm]: 'none' },
		flexDirection: 'column',
		gap: 12,
	},
	wide: { display: { default: 'none', [sm]: 'block' } },
	heading: {
		margin: 0,
		fontSize: size.title,
		lineHeight: size.titleLine,
		fontWeight: 'inherit',
		fontVariationSettings: font.normal,
		color: colors.foreground,
	},
	lead: {
		margin: 0,
		fontSize: size.body,
		lineHeight: size.bodyLine,
		color: colors.mutedForeground,
	},
	scroll: { flexGrow: 1, minHeight: 0 },
	viewport: { height: '100%' },
	panel: {
		display: 'flex',
		flexDirection: 'column',
		gap: 24,
		paddingInline: 24,
		paddingBottom: 24,
	},
	rows: { display: 'flex', flexDirection: 'column' },
	row: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 24,
		paddingBlock: 16,
		borderBottomWidth: { default: 1, ':last-child': 0 },
		borderBottomStyle: 'solid',
		borderBottomColor: `color-mix(in srgb, ${colors.border} 60%, transparent)`,
	},
	rowText: { display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 },
	rowLabel: {
		fontSize: size.body,
		lineHeight: size.bodyLine,
		color: colors.foreground,
	},
	rowHint: {
		fontSize: size.caption,
		lineHeight: size.captionLine,
		color: colors.mutedForeground,
	},
	control: { flexShrink: 0 },
	invite: { paddingTop: 16 },
})

const sections = [
	{
		id: 'general',
		label: 'General',
		icon: IconSettings,
		description: 'Workspace name, language, and region.',
	},
	{
		id: 'notifications',
		label: 'Notifications',
		icon: IconBell,
		description: 'What reaches your inbox and when.',
	},
	{
		id: 'appearance',
		label: 'Appearance',
		icon: IconPalette,
		description: 'Theme and density for this device.',
	},
	{
		id: 'security',
		label: 'Security',
		icon: IconShield,
		description: 'Sign-in protection and active sessions.',
	},
	{
		id: 'members',
		label: 'Members',
		icon: IconUsers,
		description: 'Who can access this workspace.',
	},
]

export default function DialogSidebar() {
	const [section, setSection] = createSignal('general')
	const current = () => sections.find((item) => item.id === section())!
	return (
		<Dialog>
			<DialogTrigger
				render={(props) => (
					<button {...props} {...button({ variant: 'secondary' })}>
						Open settings
					</button>
				)}
			/>
			<DialogBackdrop />
			<DialogContent width="xl" contentStyles={s.body}>
				<Tabs
					orientation="vertical"
					value={section()}
					onValueChange={setSection}
					styles={s.shell}
				>
					<div {...stylex.props(s.sidebar)}>
						<DialogTitle {...stylex.props(s.sidebarTitle)}>
							Settings
						</DialogTitle>
						<DialogDescription {...stylex.props(s.srOnly)}>
							Workspace and account settings.
						</DialogDescription>
						<span id="settings-group" {...stylex.props(s.groupLabel)}>
							Workspace
						</span>
						<TabsList aria-labelledby="settings-group">
							<For each={sections}>
								{(item) => (
									<TabsTab
										value={item.id}
										label={item.label}
										icon={item.icon}
									/>
								)}
							</For>
						</TabsList>
					</div>
					<div {...stylex.props(s.main)}>
						<div {...stylex.props(s.head)}>
							<div {...stylex.props(s.narrow)}>
								{/* The dialog's one DialogTitle lives in the sidebar (a
								    referenced title names the dialog even while hidden);
								    this is the visible heading on narrow screens. */}
								<h2 {...stylex.props(s.heading)}>Settings</h2>
								<Select
									items={sections.map((item) => ({
										value: item.id,
										label: item.label,
									}))}
									value={section()}
									onValueChange={(value) => value && setSection(value)}
								>
									<SelectTrigger aria-label="Section" />
									<SelectContent>
										<For each={sections}>
											{(item) => (
												<SelectItem
													value={item.id}
													label={item.label}
													icon={item.icon}
												/>
											)}
										</For>
									</SelectContent>
								</Select>
							</div>
							<h3 {...stylex.props(s.heading, s.wide)}>{current().label}</h3>
							<p {...stylex.props(s.lead, s.wide)}>{current().description}</p>
						</div>
						<ScrollArea styles={s.scroll}>
							<ScrollAreaViewport styles={s.viewport}>
								<ScrollAreaContent>
									<TabsPanel value="general" {...stylex.props(s.panel)}>
										<GeneralPanel />
									</TabsPanel>
									<TabsPanel value="notifications" {...stylex.props(s.panel)}>
										<NotificationsPanel />
									</TabsPanel>
									<TabsPanel value="appearance" {...stylex.props(s.panel)}>
										<AppearancePanel />
									</TabsPanel>
									<TabsPanel value="security" {...stylex.props(s.panel)}>
										<SecurityPanel />
									</TabsPanel>
									<TabsPanel value="members" {...stylex.props(s.panel)}>
										<MembersPanel />
									</TabsPanel>
								</ScrollAreaContent>
							</ScrollAreaViewport>
							<ScrollAreaScrollbar />
						</ScrollArea>
					</div>
				</Tabs>
			</DialogContent>
		</Dialog>
	)
}

// Section panels: placeholder settings built from the library's controls.
// Each row is a label and a description on the left, a control on the right.

function SettingRow(props: {
	label: string
	description?: string
	children: JSX.Element
}) {
	return (
		<div {...stylex.props(s.row)}>
			<div {...stylex.props(s.rowText)}>
				<span {...stylex.props(s.rowLabel)}>{props.label}</span>
				<span {...stylex.props(s.rowHint)}>{props.description}</span>
			</div>
			<div {...stylex.props(s.control)}>{props.children}</div>
		</div>
	)
}

function Choice(props: {
	label: string
	options: { value: string; label: string; icon?: typeof IconSun }[]
	defaultValue: string
	borderless?: boolean
}) {
	const [value, setValue] = createSignal<string | null>(props.defaultValue)
	return (
		<Select items={props.options} value={value()} onValueChange={setValue}>
			<SelectTrigger
				aria-label={props.label}
				variant={props.borderless ? 'borderless' : undefined}
			/>
			<SelectContent>
				<For each={props.options}>
					{(option) => (
						<SelectItem
							value={option.value}
							label={option.label}
							icon={option.icon}
						/>
					)}
				</For>
			</SelectContent>
		</Select>
	)
}

/** The row already shows the label, so the switch is named, not labeled. */
function Toggle(props: { label: string; defaultChecked: boolean }) {
	const [checked, setChecked] = createSignal(props.defaultChecked)
	return (
		<Switch
			aria-label={props.label}
			checked={checked()}
			onCheckedChange={setChecked}
		/>
	)
}

function GeneralPanel() {
	return (
		<>
			<Field>
				<FieldLabel>Workspace name</FieldLabel>
				<FieldControl defaultValue="Acme Inc" placeholder="Acme Inc" />
			</Field>
			<div {...stylex.props(s.rows)}>
				<SettingRow
					label="Language"
					description="Used for the interface and emails."
				>
					<Choice
						label="Language"
						defaultValue="en"
						options={[
							{ value: 'en', label: 'English' },
							{ value: 'fr', label: 'Français' },
							{ value: 'de', label: 'Deutsch' },
							{ value: 'ja', label: '日本語' },
						]}
					/>
				</SettingRow>
				<SettingRow
					label="Timezone"
					description="Dates and reminders follow it."
				>
					<Choice
						label="Timezone"
						defaultValue="utc+1"
						options={[
							{ value: 'utc-8', label: '(UTC−8) Pacific' },
							{ value: 'utc-5', label: '(UTC−5) Eastern' },
							{ value: 'utc+0', label: '(UTC+0) London' },
							{ value: 'utc+1', label: '(UTC+1) Paris' },
							{ value: 'utc+9', label: '(UTC+9) Tokyo' },
						]}
					/>
				</SettingRow>
			</div>
		</>
	)
}

function NotificationsPanel() {
	return (
		<div {...stylex.props(s.rows)}>
			<SettingRow
				label="Daily digest"
				description="One email each morning with what changed."
			>
				<Toggle label="Daily digest" defaultChecked />
			</SettingRow>
			<SettingRow label="Mentions" description="When someone @-mentions you.">
				<Toggle label="Mentions" defaultChecked />
			</SettingRow>
			<SettingRow
				label="Product updates"
				description="New features, once a month at most."
			>
				<Toggle label="Product updates" defaultChecked={false} />
			</SettingRow>
		</div>
	)
}

function AppearancePanel() {
	return (
		<div {...stylex.props(s.rows)}>
			<SettingRow
				label="Theme"
				description="Follows the system unless you pick one."
			>
				<Choice
					label="Theme"
					defaultValue="system"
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
					label="Density"
					defaultValue="default"
					options={[
						{ value: 'default', label: 'Default' },
						{ value: 'compact', label: 'Compact' },
					]}
				/>
			</SettingRow>
		</div>
	)
}

function SecurityPanel() {
	return (
		<div {...stylex.props(s.rows)}>
			<SettingRow
				label="Two-factor authentication"
				description="A code from your authenticator app at sign-in."
			>
				<Toggle label="Two-factor authentication" defaultChecked />
			</SettingRow>
			<SettingRow
				label="New sign-in alerts"
				description="Email when a new device signs in."
			>
				<Toggle label="New sign-in alerts" defaultChecked />
			</SettingRow>
			<SettingRow
				label="Active sessions"
				description="3 devices are signed in right now."
			>
				<button
					type="button"
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					Sign out everywhere
				</button>
			</SettingRow>
		</div>
	)
}

const members = [
	{ name: 'Jane Doe', email: 'jane@acme.com', role: 'owner' },
	{ name: 'Sam Park', email: 'sam@acme.com', role: 'admin' },
	{ name: 'Ravi Patel', email: 'ravi@acme.com', role: 'member' },
]

const roles = [
	{ value: 'owner', label: 'Owner' },
	{ value: 'admin', label: 'Admin' },
	{ value: 'member', label: 'Member' },
]

function MembersPanel() {
	return (
		<div {...stylex.props(s.rows)}>
			<For each={members}>
				{(member) => (
					<SettingRow label={member.name} description={member.email}>
						<Choice
							label={`Role of ${member.name}`}
							defaultValue={member.role}
							options={roles}
							borderless
						/>
					</SettingRow>
				)}
			</For>
			<div {...stylex.props(s.invite)}>
				<button
					type="button"
					{...button({ variant: 'secondary', size: 'compact' })}
				>
					Invite people
				</button>
			</div>
		</div>
	)
}
